"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import styles from "./SoftcreamApp.module.css";

type Post = {
  id: string;
  brand: string;
  shop: string;
  branch: string;
  date: string;
  memo: string;
  photo: string;
};

type ExchangePost = {
  id: string;
  brand: string;
  shop: string;
  branch: string;
  memo: string;
  color: string;
};

const storageKey = "softcream-exchange-posts";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const coneImage = `${basePath}/softcream-cone.png`;

const brands = [
  "ガスト",
  "サイゼリヤ",
  "ジョナサン",
  "ココス",
  "デニーズ",
  "ロイヤルホスト",
  "びっくりドンキー",
  "その他"
];

const exchangePool: ExchangePost[] = [
  {
    id: "exchange-1",
    brand: "○○レストラン",
    shop: "駅前店",
    branch: "東京",
    memo: "てっぺんが少し右にくるん。やわらかめで、手作り感がある一枚。",
    color: "#bdefff"
  },
  {
    id: "exchange-2",
    brand: "ファミレスメモ",
    shop: "ロードサイド店",
    branch: "大阪",
    memo: "巻きが高くて、コーンに対してまっすぐ。きれいめソフト。",
    color: "#ffe2a1"
  },
  {
    id: "exchange-3",
    brand: "今日の一枚",
    shop: "ショッピングモール店",
    branch: "福岡",
    memo: "下の段がふっくら。先端だけきゅっと細い、かわいい形。",
    color: "#ffd1df"
  }
];

const steps = [
  {
    title: "お店で見つける",
    text: "ファミレスのソフトクリームを楽しむ。形の違いを見つけたらチャンス。"
  },
  {
    title: "同じルールで撮る",
    text: "手で持って、同じ画角で1つだけ撮影。加工はしない。"
  },
  {
    title: "投稿して交換する",
    text: "自分の1枚を投稿すると、誰かの1枚が見られる。"
  }
];

const rules = ["同じ画角で撮影", "手で持って撮影", "1つだけ写す", "加工はしない"];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function makeId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function SoftcreamApp() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [brand, setBrand] = useState(brands[0]);
  const [customBrand, setCustomBrand] = useState("");
  const [shop, setShop] = useState("");
  const [branch, setBranch] = useState("");
  const [date, setDate] = useState(today());
  const [memo, setMemo] = useState("");
  const [photo, setPhoto] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const currentBrand = brand === "その他" ? customBrand.trim() : brand;
  const latestPost = posts[0];
  const revealedPost = useMemo(() => {
    if (posts.length === 0) return null;
    return exchangePool[(posts.length - 1) % exchangePool.length];
  }, [posts.length]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setPosts(JSON.parse(saved));
    } catch {
      setPosts([]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(posts));
  }, [posts]);

  useEffect(() => {
    if (!cameraOpen) return;
    let active = true;

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCameraError("");
      })
      .catch(() => {
        setCameraError("カメラを使えませんでした。写真を選ぶ、または「その場で撮る」から投稿できます。");
      });

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [cameraOpen]);

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhoto(await readFileAsDataUrl(file));
    event.target.value = "";
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 900;
    canvas.height = video.videoHeight || 1200;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setPhoto(canvas.toDataURL("image/jpeg", 0.9));
    setCameraOpen(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo || !currentBrand || !shop.trim()) return;

    const newPost: Post = {
      id: makeId(),
      brand: currentBrand,
      shop: shop.trim(),
      branch: branch.trim(),
      date,
      memo: memo.trim(),
      photo
    };

    setPosts((current) => [newPost, ...current]);
    setShop("");
    setBranch("");
    setMemo("");
    setPhoto("");
    setDate(today());
    if (brand === "その他") setCustomBrand("");
  }

  function clearPosts() {
    if (window.confirm("このブラウザに保存した投稿を全部消しますか？")) {
      setPosts([]);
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
            <span className={styles.logoSoft}>ソフトクリーム</span>
            <span className={styles.logoMap}>
              <span>交</span>
              <span>換</span>
            </span>
          </h1>
          <p className={styles.heroCatch}>
            あなたの一枚が <strong>“誰かの一枚”</strong> と交換される。
          </p>
          <p className={styles.heroLead}>
            ファミレスのソフトクリームは、人の手で作られているからこそ、かたちに個性があります。
            自分の写真を1枚投稿すると、誰かが投稿した1枚が開きます。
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
            <ExchangePreview revealedPost={revealedPost} />
            <div className={styles.phoneCard}>
              <img src={coneImage} alt="" />
              <div>
                <strong>{revealedPost ? revealedPost.brand : "交換待ち"}</strong>
                <p>{revealedPost ? revealedPost.memo : "1枚投稿すると、誰かのソフトが開きます。"}</p>
              </div>
            </div>
            <button className={styles.phonePostButton} type="button">
              このソフトを交換に出す！
            </button>
            <div className={styles.phoneNav}>
              <span>交換</span>
              <span>投稿</span>
              <span>ルール</span>
              <span>自分の記録</span>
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
                写真を選ぶ
                <input type="file" accept="image/*" onChange={handlePhotoChange} />
              </label>
              <label className={styles.toolButton}>
                その場で撮る
                <input type="file" accept="image/*" capture="environment" onChange={handlePhotoChange} />
              </label>
              <button className={styles.toolButton} type="button" onClick={() => setCameraOpen(true)}>
                カメラを開く
              </button>
            </div>
          </div>

          <div className={styles.fields}>
            <label>
              ファミレス
              <select value={brand} onChange={(event) => setBrand(event.target.value)}>
                {brands.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            {brand === "その他" ? (
              <label>
                店舗名を入力
                <input value={customBrand} onChange={(event) => setCustomBrand(event.target.value)} placeholder="例：地元のレストラン" required />
              </label>
            ) : null}

            <label>
              店舗
              <input value={shop} onChange={(event) => setShop(event.target.value)} placeholder="例：ガスト" required />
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
            <textarea value={memo} onChange={(event) => setMemo(event.target.value)} rows={3} placeholder="例：巻きが高くて、先端が右にぴょん。" />
          </label>

          <button className={styles.submitButton} type="submit">
            投稿して1枚交換する
          </button>
        </form>

        <section className={styles.exchangePanel}>
          <div className={styles.panelHeading}>
            <p>Exchange</p>
            <h2>交換で届いた一枚</h2>
          </div>
          {revealedPost ? (
            <article className={styles.revealedCard}>
              <div className={styles.revealedPhoto} style={{ background: revealedPost.color }}>
                <img src={coneImage} alt="交換で届いたソフトクリーム" />
              </div>
              <span>{revealedPost.brand}</span>
              <h3>
                {revealedPost.shop} {revealedPost.branch}
              </h3>
              <p>{revealedPost.memo}</p>
            </article>
          ) : (
            <article className={styles.lockedCard}>
              <div className={styles.lockIcon}>?</div>
              <h3>まだ見られません</h3>
              <p>自分のソフトクリームを1枚投稿すると、誰かの1枚がここに開きます。</p>
            </article>
          )}
          <div className={styles.exchangeFooter}>
            <span>あなたの投稿: {posts.length}枚</span>
            <button type="button" onClick={clearPosts}>記録を消す</button>
          </div>
        </section>
      </section>

      <section className={styles.gallery}>
        <div className={styles.panelHeading}>
          <p>My Softs</p>
          <h2>自分が交換に出した一枚</h2>
        </div>
        <div className={styles.cards}>
          {posts.length === 0 ? (
            <article className={styles.emptyCard}>
              <img src={coneImage} alt="" />
              <h3>まだ投稿はありません</h3>
              <p>最初のソフトクリームを撮ると、交換が始まります。</p>
            </article>
          ) : (
            posts.map((post) => (
              <article className={styles.postCard} key={post.id}>
                <img src={post.photo} alt={`${post.brand} ${post.branch}のソフトクリーム`} />
                <div>
                  <span>{post.brand}</span>
                  <h3>
                    {post.shop} {post.branch}
                  </h3>
                  <p>{post.date}</p>
                  <p>{post.memo || "メモなし"}</p>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {cameraOpen ? (
        <div className={styles.cameraLayer} role="dialog" aria-modal="true" aria-label="カメラで撮影">
          <div className={styles.cameraBox}>
            <video ref={videoRef} autoPlay playsInline muted />
            {cameraError ? <p className={styles.cameraError}>{cameraError}</p> : null}
            <div className={styles.cameraActions}>
              <button type="button" onClick={() => setCameraOpen(false)}>
                閉じる
              </button>
              <button type="button" onClick={capturePhoto}>
                撮影する
              </button>
            </div>
          </div>
        </div>
      ) : null}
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
