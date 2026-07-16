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

type GachaPrize = {
  id: string;
  shop: string;
  branch: string;
  memo: string;
  color: string;
  rarity: string;
};

type SavedData = {
  myPosts?: Post[];
  gachaPrizes?: GachaPrize[];
  exchangePosts?: GachaPrize[];
};

const storageKey = "softcream-exchange-mobile-v1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const coneImage = `${basePath}/softcream-cone.png`;

const prizePool: GachaPrize[] = [
  {
    id: "prize-1",
    shop: "駅前レストラン",
    branch: "東京",
    memo: "てっぺんが少し右にくるん。やわらかめで、手作り感がある一枚。",
    color: "#bdefff",
    rarity: "ふんわりレア"
  },
  {
    id: "prize-2",
    shop: "ロードサイド店",
    branch: "大阪",
    memo: "巻きが高くて、コーンに対してまっすぐ。きれいめソフト。",
    color: "#ffe2a1",
    rarity: "まっすぐレア"
  },
  {
    id: "prize-3",
    shop: "モールのファミレス",
    branch: "福岡",
    memo: "下の段がふっくら。先端だけきゅっと細い、かわいい形。",
    color: "#ffd1df",
    rarity: "ぷっくりレア"
  },
  {
    id: "prize-4",
    shop: "海の近くのお店",
    branch: "神奈川",
    memo: "少し斜めに伸びていて、今日だけの形って感じがする。",
    color: "#d9f7bf",
    rarity: "きまぐれレア"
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
    title: "投稿してガチャ",
    text: "自分の1枚を入れると、ガチャから誰かの1枚が出てくる。"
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

function pickPrize(count: number): GachaPrize {
  const item = prizePool[count % prizePool.length];
  return {
    ...item,
    id: makeId(item.id)
  };
}

export function SoftcreamApp() {
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [gachaPrizes, setGachaPrizes] = useState<GachaPrize[]>([]);
  const [shop, setShop] = useState("");
  const [branch, setBranch] = useState("");
  const [date, setDate] = useState(today());
  const [memo, setMemo] = useState("");
  const [photo, setPhoto] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const [photoStatus, setPhotoStatus] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [isRolling, setIsRolling] = useState(false);

  const latestPrize = gachaPrizes[0] ?? null;
  const savedData = useMemo<SavedData>(() => ({ myPosts, gachaPrizes }), [myPosts, gachaPrizes]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved) as SavedData;
      setMyPosts(parsed.myPosts ?? []);
      setGachaPrizes(parsed.gachaPrizes ?? parsed.exchangePosts ?? []);
    } catch {
      setMyPosts([]);
      setGachaPrizes([]);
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
    if (!photo || isRolling) return;

    const newPost: Post = {
      id: makeId("my-soft"),
      shop: shop.trim() || "名前未入力のお店",
      branch: branch.trim(),
      date,
      memo: memo.trim(),
      photo
    };
    const newPrize = pickPrize(myPosts.length);

    setMyPosts((current) => [newPost, ...current]);
    setShop("");
    setBranch("");
    setMemo("");
    setPhoto("");
    setPhotoStatus("");
    setDate(today());
    setIsRolling(true);

    window.setTimeout(() => {
      setGachaPrizes((current) => [newPrize, ...current]);
      setIsRolling(false);
      setSaveNotice("ガチャ結果と自分の投稿をアルバムに保存しました");
    }, 950);
  }

  function clearAlbums() {
    if (window.confirm("このスマホ・ブラウザに保存したアルバムを全部消しますか？")) {
      setMyPosts([]);
      setGachaPrizes([]);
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
          <p className={styles.kicker}>Soft Serve Gacha</p>
          <h1 className={styles.logoTitle} aria-label="ソフトクリームガチャ">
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

              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoOuter}`} x="410" y="255" textAnchor="middle">
                ガチャ
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoExchangePinkMiddle}`} x="410" y="255" textAnchor="middle">
                ガチャ
              </text>
              <text className={`${styles.logoSvgText} ${styles.logoExchangeLine} ${styles.logoExchangePinkFill}`} x="410" y="255" textAnchor="middle">
                ガチャ
              </text>
            </svg>
          </h1>
          <p className={styles.heroCatch}>
            あなたの一枚で <strong>ソフトクリームガチャ</strong> が回る。
          </p>
          <p className={styles.heroLead}>
            写真を1枚投稿すると、ガチャガチャから誰かのソフトクリームが出てきます。
            自分の投稿とガチャで出た一枚は、それぞれ別のアルバムに残ります。
          </p>
        </div>

        <div className={styles.phoneWrap}>
          <div className={styles.phoneHand} aria-hidden="true" />
          <div className={styles.phoneArt} aria-label="ソフトクリームガチャのプレビュー">
            <div className={styles.phoneTop}>
              <span>ソフトクリーム</span>
              <strong>ガチャ</strong>
              <button type="button" aria-label="メニュー">≡</button>
            </div>
            <GachaMachine prize={latestPrize} isRolling={isRolling} compact />
            <div className={styles.phoneCard}>
              <img src={coneImage} alt="" />
              <div>
                <strong>{latestPrize ? latestPrize.rarity : "ガチャ待ち"}</strong>
                <p>{latestPrize ? latestPrize.memo : "1枚投稿すると、カプセルがころんと出ます。"}</p>
              </div>
            </div>
            <button className={styles.phonePostButton} type="button">
              1枚入れてガチャを回す！
            </button>
            <div className={styles.phoneNav}>
              <span>ガチャ</span>
              <span>投稿</span>
              <span>結果アルバム</span>
              <span>自分アルバム</span>
            </div>
          </div>
        </div>

        <div className={styles.bestBadge}>今日の<br />ベストソフトで<br />ガチャろう！</div>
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
                  <div className={styles.gachaStep}>
                    <GachaMachine prize={latestPrize} isRolling={isRolling} compact />
                    <p>投稿したらカプセルが出る</p>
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
            <h2>自分の1枚をガチャに入れる</h2>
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

          <button className={styles.submitButton} type="submit" disabled={!photo || isRolling}>
            {isRolling ? "ガチャ回転中..." : "投稿してガチャを回す"}
          </button>
        </form>

        <section className={styles.exchangePanel}>
          <div className={styles.panelHeading}>
            <p>Gacha</p>
            <h2>ガチャ結果</h2>
          </div>
          <GachaMachine prize={latestPrize} isRolling={isRolling} />
          <div className={styles.exchangeFooter}>
            <span>ガチャ結果: {gachaPrizes.length}枚 / 自分の投稿: {myPosts.length}枚</span>
            <button type="button" onClick={clearAlbums}>アルバムを消す</button>
          </div>
        </section>
      </section>

      <section className={styles.albumSection}>
        <Album title="ガチャ結果アルバム" label="Gacha Album" items={gachaPrizes} emptyText="投稿すると、ガチャで出たソフトがここに残ります。" />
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

function GachaMachine({ prize, isRolling, compact = false }: { prize: GachaPrize | null; isRolling: boolean; compact?: boolean }) {
  return (
    <article className={`${styles.gachaMachine} ${compact ? styles.gachaCompact : ""} ${isRolling ? styles.gachaRolling : ""}`}>
      <div className={styles.gachaDome}>
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className={styles.gachaBody}>
        <div className={styles.gachaWindow}>
          <strong>{isRolling ? "ぐるぐる..." : prize ? prize.rarity : "READY"}</strong>
        </div>
        <div className={styles.gachaHandle} aria-hidden="true" />
        <div className={styles.gachaSlot} aria-hidden="true" />
      </div>
      <div className={styles.gachaTray}>
        {isRolling ? (
          <div className={styles.capsuleRolling}>?</div>
        ) : prize ? (
          <>
            <div className={styles.prizeBurst} aria-hidden="true">
              {Array.from({ length: 16 }).map((_, index) => (
                <span key={index} />
              ))}
            </div>
            <div className={styles.capsuleOpen} style={{ background: prize.color }}>
              <img src={coneImage} alt="ガチャで出たソフトクリーム" />
            </div>
          </>
        ) : (
          <div className={styles.capsuleWaiting}>?</div>
        )}
      </div>
      {!compact ? (
        prize && !isRolling ? (
          <div className={styles.gachaResult}>
            <span>{prize.rarity}</span>
            <h3>
              {prize.shop} {prize.branch}
            </h3>
            <p>{prize.memo}</p>
          </div>
        ) : (
          <div className={styles.gachaResult}>
            <span>まだ回していません</span>
            <h3>写真を1枚入れてね</h3>
            <p>投稿すると、カプセルから誰かのソフトが出てきます。</p>
          </div>
        )
      ) : null}
    </article>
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
  items: GachaPrize[];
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
              <span>{item.rarity}</span>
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
