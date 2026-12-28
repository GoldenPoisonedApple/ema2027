import "server-only";

import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

/**
 * サーバー内部・社内ネットワークへ到達しうるアドレス帯
 * 利用者が入力した URL をサーバーから取得するため、SSRF の踏み台にならないよう拒否する
 */
const NON_PUBLIC_ADDRESSES = (() => {
  const list = new BlockList();
  // IPv4
  list.addSubnet("0.0.0.0", 8, "ipv4"); // 「このネットワーク」
  list.addSubnet("10.0.0.0", 8, "ipv4"); // プライベート
  list.addSubnet("100.64.0.0", 10, "ipv4"); // CGNAT
  list.addSubnet("127.0.0.0", 8, "ipv4"); // ループバック
  list.addSubnet("169.254.0.0", 16, "ipv4"); // リンクローカル（クラウドのメタデータを含む）
  list.addSubnet("172.16.0.0", 12, "ipv4"); // プライベート
  list.addSubnet("192.0.0.0", 24, "ipv4"); // IETF プロトコル割り当て
  list.addSubnet("192.168.0.0", 16, "ipv4"); // プライベート
  list.addSubnet("198.18.0.0", 15, "ipv4"); // ベンチマーク
  list.addSubnet("224.0.0.0", 3, "ipv4"); // マルチキャスト・予約・ブロードキャスト
  // IPv6
  list.addAddress("::", "ipv6"); // 未指定
  list.addAddress("::1", "ipv6"); // ループバック
  // IPv4 射影（::ffff:0:0/96）は登録しない。BlockList は IPv4 を射影形式で IPv6 ルールとも照合するため、全 IPv4 が一致してしまう
  list.addSubnet("64:ff9b::", 96, "ipv6"); // NAT64
  list.addSubnet("fc00::", 7, "ipv6"); // ユニークローカル
  list.addSubnet("fe80::", 10, "ipv6"); // リンクローカル
  list.addSubnet("ff00::", 8, "ipv6"); // マルチキャスト
  return list;
})();

/** IPv4 射影 IPv6（::ffff:a.b.c.d）から IPv4 部分を取り出す */
const IPV4_MAPPED = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i;

const isPublicAddress = (address: string): boolean => {
  const mapped = IPV4_MAPPED.exec(address);
  if (mapped !== null) {
    return isPublicAddress(mapped[1]);
  }
  const family = isIP(address);
  if (family === 0) {
    return false;
  }
  return !NON_PUBLIC_ADDRESSES.check(address, family === 4 ? "ipv4" : "ipv6");
};

/**
 * URL のホストが公開アドレスだけに解決されるか
 * 名前解決の結果が 1 つでも非公開アドレスなら拒否する
 *
 * 検査後に実際の接続で名前解決し直すため、DNS rebinding は完全には防げない。
 * 根本的にはインフラ側で外向き通信の宛先を制限する
 */
export async function isPublicHost(url: URL): Promise<boolean> {
  // IPv6 リテラルは URL#hostname で [] 付きになる
  const hostname = url.hostname.replace(/^\[(.*)\]$/, "$1");
  if (isIP(hostname) !== 0) {
    return isPublicAddress(hostname);
  }
  try {
    const addresses = await lookup(hostname, { all: true, verbatim: true });
    return addresses.length > 0 && addresses.every(({ address }) => isPublicAddress(address));
  } catch {
    return false;
  }
}
