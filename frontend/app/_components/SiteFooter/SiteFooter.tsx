import { classNames } from "../../_lib/classNames";
import { LinkPreview } from "../LinkPreview/LinkPreview";
import { PrivacyPolicyDialog } from "../PrivacyPolicyDialog/PrivacyPolicyDialog";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <section className={styles.section}>
          <h2 className={styles.heading}>制作</h2>
          <dl className={styles.credits}>
            <div>
              <dt>主催</dt>
              <dd>吹きこぼされた</dd>
            </div>
            <div>
              <dt>Frontend</dt>
              <dd>ミソギンチャク</dd>
            </div>
            <div>
              <dt>Backend</dt>
              <dd>富士の天然水</dd>
            </div>
            <div>
              <dt>Infrastructure</dt>
              <dd>へっへっへ</dd>
            </div>
			<div>
				<dt>Security</dt>
				<dd>国士無双三十六面待ち</dd>
			</div>
			<div>
              <dt>Design</dt>
              <dd>Tipsy_Cat</dd>
            </div>
            <div>
              <dt>Analysis</dt>
              <dd>丁寧な雑煮</dd>
            </div>
			<div>
				<dt>Legal</dt>
				<dd>二番煎じ専門店</dd>
			</div>
          </dl>
        </section>

        <section className={styles.section}>
          <h2 className={styles.heading}>素材</h2>
          <dl className={styles.credits}>
            <div>
              <dt>フォント</dt>
              <dd>
                <a
                  className={styles.link}
                  href="https://fonts.google.com/noto/specimen/Noto+Serif+JP"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Noto Serif JP
                </a> 様
              </dd>
            </div>
            <div>
              <dt>羊イラスト</dt>
              <dd>
                <a
                  className={styles.link}
                  href="https://sozai-good.com/illust/animal/sheep/cool-sheep/116080"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  素材Good
                </a> 様
              </dd>
            </div>
            <div>
              <dt>アイコン</dt>
              <dd>
                <a
                  className={styles.link}
                  href="https://icooon-mono.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ICOON MONO
                </a> 様
              </dd>
            </div>
          </dl>
        </section>

        <section className={classNames(styles.section, styles.wide)}>
          <h2 className={styles.heading}>その他</h2>
          <div className={styles.text}>
            <p>
              皆様におかれましては去年はどのような年だったでしょうか？私は10月までほぼ何もしませんでした。そのせいで12月に全てのしわ寄せが来て、危うく年を越せなくなるところでした。いやー危ない所でした。<br/>
			  閑話休題、去年のベストバイはフィギュアでした。(人生初購入)
			</p>
            <LinkPreview url="https://furyu-hm.com/products/tnl-ks9sk3" />
            <p>
              ｳﾜｰなんだその目は！ｵｲｵｲｵｲ恋じゃん！え！恋してるじゃんその目は！お父さん聞いてないぞ！ｱーいけませんね！となり購入しました。一目惚れでした。届くのが楽しみです。<br/>
			  それでは、今年も皆様にとって素晴らしい一年となりますように。</p>
          </div>
        </section>

        <div className={styles.bottom}>
          <PrivacyPolicyDialog triggerClassName={styles.link}>
            <section className={styles.policySection}>
              <h3>1. 取得する情報</h3>
              <p>当サイトでは、利用者がサービスを利用する際に、以下の情報を取得します。</p>
              <ul>
                <li>絵馬の内容と名前</li>
                <li>IP アドレス</li>
                <li>閲覧したページや日時</li>
                <li>Cookie（利用者を識別するためのもの）</li>
              </ul>
            </section>
            <section className={styles.policySection}>
              <h3>2. 利用目的</h3>
              <p>取得した情報は、以下の目的で利用します。</p>
              <ul>
                <li>当サービスの提供・運営のため</li>
                <li>不正アクセスや荒らし行為などの防止および対応のため</li>
                <li>サーバーで発生した問題の原因究明および解決のため</li>
              </ul>
            </section>
            <section className={styles.policySection}>
              <h3>3. 情報の管理</h3>
              <p>
                取得した情報は適切に管理し、法令に基づく場合を除き、利用者の同意なく第三者に提供することはありません。
              </p>
            </section>
          </PrivacyPolicyDialog>
          <p className={styles.copyright}>© 2027 絵馬</p>
        </div>
      </div>
    </footer>
  );
}
