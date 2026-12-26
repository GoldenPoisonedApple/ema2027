import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <h1 className={styles.title}>絵馬</h1>
        <span className={styles.rule} aria-hidden="true" />
		<p className={styles.era}>2027年  丁未</p>
		<p className={styles.era}>新年あけましておめでとうございます</p>
        <p className={styles.lead}>
          せっかくなので今年の抱負や去年の感想を、絵馬に書いてみてはいかがでしょう。
        </p>
        <p className={styles.notice}>
          去年の方が馬だろ！というのはさておいて。<br />
		  絵馬の起源は神事の際に馬を献上する風習に遡り、現代では祈願やその願いが叶った謝礼として奉納するものだそうです。<br />
          去年はリーマン予想の証明だとか脆弱性がどうだとか、AI(LLM)の強さが一層全面に出た年でした。<br/>
		  まぁ人間は頑張れるところから。とりあえず絵馬なんて書いてみるといいと思います。<br />
		  今年のベストバイとか。
        </p>
        {/* 奉納場所との境目 */}
        <span className={styles.divider} aria-hidden="true" />
      </div>
    </header>
  );
}
