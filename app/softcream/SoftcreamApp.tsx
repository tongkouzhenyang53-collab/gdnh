"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import styles from "./SoftcreamApp.module.css";

type Post = {
  id: string;
  shop: string;
  branch: string;
  date: string;
  memo: string;
  photo: string;
};

type ExchangePost = {
  id: string;
  shop: string;
  branch: string;
  memo: string;
  color: string;
};

type SavedData = {
  myPosts: Post[];
  exchangePosts: ExchangePost[];
};

const storageKey = "softcream-exchange-mobile-v1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const coneImage = `${basePath}/softcream-cone.png`;

const exchangePool: ExchangePost[] = [
  {
    id: "exchange-1",
    shop: "駅前レストラン",
    branch: "東京",
    memo: "てっぺんが少し右にくるん。やわらかめで、手作り感がある一枚。",
    color: "#bdefff"
  },
  {
    id: "exchange-2",
    shop: "ロードサイド店",
    branch: "大阪",
    memo: "巻きが高くて、コーンに対してまっすぐ。きれいめソフト。",
    color: "#ffe2a1"
  },
  {
    id: "exchange-3",
    shop: "モールのファミレス",
    branch: "福岡",
    memo: "下の段がふっくら。先端だけきゅっと細い、かわいい形。",
    color: "#ffd1df"
  },
  {
    id: "exchange-4",
    shop: "海の近くのお店",
    branch: "神奈川",
    memo: "少し斜めに伸びていて、今日だけの形って感じがする。",
    color: "#d9f7bf"
  }
];

const steps = [
  {
    title: "お店で見つける",
    text: "ファミレスでソフトクリームを見つけたら、形をそっと観察。"
  },
  {
    title: "同じルールで撮る",
    text: "手で持って、同じ画角で1つだけ。写真はそのまま残す。"
  },
  {
    title: "投稿して交換",
    text: "自分の1枚を出すと、誰かの1枚が魔法みたいに開く。"
  }
];

const rules = ["同じ画角で撮影", "手で持って撮影", "1つだけ写す", "加工はしない"];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () => reject(new Error("画像を読み込めませんでした")));
    image.src = src;
  });
}

async function readFileAsCompressedDataUrl(file: File) {
  if (!file.type.startsWith("image/")) return readFileAsDataUrl(file);

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const maxLength = 1400;
    const scale = Math.min(1, maxLength / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return readFileAsDataUrl(file);
    context.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function pickExchange(count: number): ExchangePost {
  const item = exchangePool[count % exchangePool.length];
  return {
    ...item,
    id: makeId(item.id)
  };
}

export function SoftcreamApp() {
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [exchangePosts, setExchangePosts] = useState<ExchangePost[]>([]);
  const [shop, setShop] = useState("");
  const [branch, setBranch] = useState("");
  const [date, setDate] = useState(today());
  const [memo, setMemo] = useState("");
  const [photo, setPhoto] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const [photoStatus, setPhotoStatus] = useState("");
  const [storageReady, setStorageReady] = useState(false);

  const latestExchange = exchangePosts[0] ?? null;
  const savedData = useMemo<SavedData>(() => ({ myPosts, exchangePosts }), [myPosts, exchangePosts]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved) as SavedData;
      setMyPosts(parsed.myPosts ?? []);
      setExchangePosts(parsed.exchangePosts ?? []);
    } catch {
      setMyPosts([]);
      setExchangePosts([]);
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(savedData));
    } catch {
      setSaveNotice("写真が多くなっています。アルバムを整理すると保存しやすくなります。");
    }
  }, [savedData, storageReady]);

  useEffect(() => {
    if (!saveNotice) return;
    const timer = window.setTimeout(() => setSaveNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [saveNotice]);

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoStatus("写真を準備中...");
    try {
      setPhoto(await readFileAsCompressedDataUrl(file));
      setPhotoStatus("写真を選べました");
    } catch {
      setPhotoStatus("写真を読み込めませんでした。別の写真で試してください。");
    } finally {
      event.target.value = "";
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) return;

    const newPost: Post = {
      id: makeId("my-soft"),
      shop: shop.trim() || "名前未入力のお店",
      branch: branch.trim(),
      date,
      memo: memo.trim(),
      photo
    };
    const newExchange = pickExchange(myPosts.length);

    setMyPosts((current) => [newPost, ...current]);
    setExchangePosts((current) => [newExchange, ...current]);
    setShop("");
    setBranch("");
    setMemo("");
    setPhoto("");
    setPhotoStatus("");
    setDate(today());
    setSaveNotice("交換アルバムと自分アルバムに保存しました");
  }

  function clearAlbums() {
    if (window.confirm("このスマホ・ブラウザに保存したアルバムを全部消しますか？")) {
      setMyPosts([]);
      setExchangePosts([]);
    }
  }

  return (
    <main className={styles.shell}>
      <section className={styles.heroPoster}>
        <div className={styles.sprinkleField} aria-hidden="true">
          {Array.from({ length: 20 }).map((_, index) => (
            <span key={index} />
          ))}
        </div>

        <div className={styles.leftCone} aria-hidden="true">
          <img src={coneImage} alt="" />
        </div>

        <div className={styles.heroMain}>
          <p className={styles.kicker}>Soft Serve Exchange</p>
          <h1 className={styles.logoTitle} aria-label="ソフトクリーム交換">
            <svg className={styles.logoSvg} viewBox="0 0 820 310" role="img" aria-hidden="true">
              <text className={`${styles.logoSvgText} ${styles.logoSoftLine} ${styles.logoOuter}`} x="410" y="105" textAnchor="middle">
                ソフトクリーム
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoSoftLine} ${styles.logoSoftMiddle}`} x="410" y="105" textAnchor="middle">
                ソフトクリーム
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoSoftLine} ${styles.logoSoftFill}`} x="410" y="105" textAnchor="middle">
                ソフトクリーム
              </text>

              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoOuter}`} x="315" y="255" textAnchor="middle">
                交
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoExchangePinkMiddle}`} x="315" y="255" textAnchor="middle">
                交
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoExchangePinkFill}`} x="315" y="255" textAnchor="middle">
                交
              </text>

              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoOuter}`} x="505" y="255" textAnchor="middle">
                換
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoExchangeBlueMiddle}`} x="505" y="255" textAnchor="middle">
                換
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoExchangeBlueFill}`} x="505" y="255" textAnchor="middle">
                換
              </text>
            </svg>
          </h1>
          <p className={styles.heroCatch}>
            あなたの一枚が <strong>“誰かの一枚”</strong> と交換される。
          </p>
          <p className={styles.heroLead}>
            写真を1枚投稿すると、交換されたソフトクリームが魔法みたいに登場します。
            自分の投稿と交換でもらった一枚は、それぞれ別のアルバムに残ります。
          </p>
        </div>

        <div className={styles.phoneWrap}>
          <div className={styles.phoneHand} aria-hidden="true" />
          <div className={styles.phoneArt} aria-label="ソフトクリーム交換のプレビュー">
            <div className={styles.phoneTop}>
              <span>ソフトクリーム</span>
              <strong>交換</strong>
              <button type="button" aria-label="メニュー">≡</button>
            </div>
            <ExchangePreview revealedPost={latestExchange} />
            <div className={styles.phoneCard}>
              <img src={coneImage} alt="" />
              <div>
                <strong>{latestExchange ? "交換できた！" : "交換待ち"}</strong>
                <p>{latestExchange ? latestExchange.memo : "1枚投稿すると、誰かのソフトが開きます。"}</p>
              </div>
            </div>
            <button className={styles.phonePostButton} type="button">
              このソフトを交換に出す！
            </button>
            <div className={styles.phoneNav}>
              <span>交換</span>
              <span>投稿</span>
              <span>交換アルバム</span>
              <span>自分アルバム</span>
            </div>
          </div>
        </div>

        <div className={styles.bestBadge}>今日の<br />ベストソフトを<br />交換しよう！</div>
      </section>

      <section className={styles.guideBand} aria-label="使い方と投稿ルール">
        <div className={styles.steps}>
          {steps.map((step, index) => (
            <article className={styles.stepCard} key={step.title}>
              <div className={styles.stepNumber}>{index + 1}</div>
              <h2>{step.title}</h2>
              <p>{step.text}</p>
              <div className={styles.stepIllustration}>
                {index === 0 ? (
                  <div className={styles.dinerScene}>
                    <div className={styles.dinerWindow} />
                    <div className={styles.dinerSofa} />
                    <div className={styles.dinerTable} />
                    <img className={styles.dinerSoftPhoto} src={coneImage} alt="" />
                  </div>
                ) : null}
                {index === 1 ? (
                  <div className={styles.cameraFrame}>
                    <img className={styles.frameConePhoto} src={coneImage} alt="" />
                  </div>
                ) : null}
                {index === 2 ? (
                  <div className={styles.exchangeGrid}>
                    <img src={coneImage} alt="" />
                    <div className={styles.exchangeArrow}>⇄</div>
                    <img src={coneImage} alt="" />
                    <p>投稿したら1枚ひらく</p>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>

        <aside className={styles.ruleBoard}>
          <h2>投稿ルール</h2>
          <ul>
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          <div className={styles.rulePhoto}>
            <div className={styles.cameraFrame}>
              <img className={styles.frameConePhoto} src={coneImage} alt="" />
            </div>
          </div>
        </aside>
      </section>

      <section className={styles.appGrid}>
        <form className={styles.postPanel} onSubmit={handleSubmit}>
          <div className={styles.panelHeading}>
            <p>Post</p>
            <h2>自分の1枚を交換に出す</h2>
          </div>

          <div className={styles.photoTools}>
            <div className={styles.photoPreview}>
              {photo ? <img src={photo} alt="投稿するソフトクリーム" /> : <div className={styles.photoEmpty}>写真待ち</div>}
            </div>
            <div className={styles.photoButtons}>
              <label className={styles.toolButton}>
                写真を選択
                <input type="file" accept="image/*" aria-label="写真を選択" onChange={handlePhotoChange} />
              </label>
              <label className={styles.toolButton}>
                その場で撮る
                <input type="file" accept="image/*" capture="environment" aria-label="その場で撮る" onChange={handlePhotoChange} />
              </label>
              {photoStatus ? <p className={styles.photoStatus}>{photoStatus}</p> : null}
            </div>
          </div>

          <div className={styles.fields}>
            <label>
              店舗名
              <input value={shop} onChange={(event) => setShop(event.target.value)} placeholder="例：駅前のファミレス" />
            </label>

            <label>
              支店名
              <input value={branch} onChange={(event) => setBranch(event.target.value)} placeholder="例：渋谷駅前店" />
            </label>

            <label>
              撮影日
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
            </label>
          </div>

          <label className={styles.memoField}>
            ひとことメモ
            <textarea value={memo} onChange={(event) => setMemo(event.target.value)} rows={3} placeholder="例：先端がぴょんとしていた。" />
          </label>

          <button className={styles.submitButton} type="submit" disabled={!photo}>
            投稿して1枚交換する
          </button>
        </form>

        <section className={styles.exchangePanel}>
          <div className={styles.panelHeading}>
            <p>Exchange</p>
            <h2>交換で届いた一枚</h2>
          </div>
          {latestExchange ? (
            <article className={styles.revealedCard} key={latestExchange.id}>
              <div className={styles.magicBurst} aria-hidden="true">
                {Array.from({ length: 12 }).map((_, index) => (
                  <span key={index} />
                ))}
              </div>
              <div className={styles.revealedPhoto} style={{ background: latestExchange.color }}>
                <img src={coneImage} alt="交換で届いたソフトクリーム" />
              </div>
              <span>交換アルバムに保存しました</span>
              <h3>
                {latestExchange.shop} {latestExchange.branch}
              </h3>
              <p>{latestExchange.memo}</p>
            </article>
          ) : (
            <article className={styles.lockedCard}>
              <div className={styles.lockIcon}>?</div>
              <h3>まだ見られません</h3>
              <p>自分のソフトクリームを1枚投稿すると、誰かの1枚がここに開きます。</p>
            </article>
          )}
          <div className={styles.exchangeFooter}>
            <span>交換済み: {exchangePosts.length}枚 / 自分の投稿: {myPosts.length}枚</span>
            <button type="button" onClick={clearAlbums}>アルバムを消す</button>
          </div>
        </section>
      </section>

      <section className={styles.albumSection}>
        <Album title="交換アルバム" label="Received" items={exchangePosts} emptyText="投稿すると、交換でもらったソフトがここに残ります。" />
        <section className={styles.album}>
          <div className={styles.panelHeading}>
            <p>My Album</p>
            <h2>自分の投稿アルバム</h2>
          </div>
          <div className={styles.cards}>
            {myPosts.length === 0 ? (
              <article className={styles.emptyCard}>
                <img src={coneImage} alt="" />
                <h3>まだ投稿はありません</h3>
                <p>最初のソフトクリームを撮ると、ここに保存されます。</p>
              </article>
            ) : (
              myPosts.map((post) => (
                <article className={styles.postCard} key={post.id}>
                  <img src={post.photo} alt={`${post.shop} ${post.branch}のソフトクリーム`} />
                  <div>
                    <span>{post.date}</span>
                    <h3>
                      {post.shop} {post.branch}
                    </h3>
                    <p>{post.memo || "メモなし"}</p>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </section>

      {saveNotice ? <div className={styles.mobileSaveNote}>{saveNotice}</div> : null}
    </main>
  );
}

function ExchangePreview({ revealedPost }: { revealedPost: ExchangePost | null }) {
  return (
    <div className={styles.exchangePreview}>
      <div className={styles.previewSlot}>
        <img src={coneImage} alt="" />
        <span>あなた</span>
      </div>
      <div className={styles.previewArrow}>⇄</div>
      <div className={`${styles.previewSlot} ${revealedPost ? styles.previewOpen : styles.previewLocked}`}>
        {revealedPost ? <img src={coneImage} alt="" /> : <strong>?</strong>}
        <span>{revealedPost ? "誰かの1枚" : "交換待ち"}</span>
      </div>
    </div>
  );
}

function Album({
  title,
  label,
  items,
  emptyText
}: {
  title: string;
  label: string;
  items: ExchangePost[];
  emptyText: string;
}) {
  return (
    <section className={styles.album}>
      <div className={styles.panelHeading}>
        <p>{label}</p>
        <h2>{title}</h2>
      </div>
      <div className={styles.cards}>
        {items.length === 0 ? (
          <article className={styles.emptyCard}>
            <img src={coneImage} alt="" />
            <h3>まだ保存はありません</h3>
            <p>{emptyText}</p>
          </article>
        ) : (
          items.map((item) => (
            <article className={styles.exchangeAlbumCard} key={item.id}>
              <div style={{ background: item.color }}>
                <img src={coneImage} alt={`${item.shop} ${item.branch}のソフトクリーム`} />
              </div>
              <span>交換でもらった一枚</span>
              <h3>
                {item.shop} {item.branch}
              </h3>
              <p>{item.memo}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
