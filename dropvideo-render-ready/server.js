import express from "express";

const app = express();
const PORT = process.env.PORT || 10000;

app.disable("x-powered-by");
app.use(express.static("public", { extensions: ["html"] }));

const allowedHosts = new Set([
  "youtube.com","youtu.be","tiktok.com","instagram.com","instagr.am",
  "twitter.com","x.com"
]);

function isAllowedMediaUrl(raw) {
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return [...allowedHosts].some(h => host === h || host.endsWith("." + h));
  } catch {
    return false;
  }
}

function json(res, status, body) {
  res.status(status).set("Cache-Control","no-store").json(body);
}

/*
  Resolve only.
  The video itself is NOT downloaded to Render.
  We ask the external resolver for a temporary/direct media URL,
  then the browser goes directly to that URL.
*/
app.get("/api/resolve", async (req, res) => {
  const source = String(req.query.url || "").trim();

  if (!source) return json(res,400,{success:false,message:"URL wajib diisi."});

  let parsed;
  try {
    parsed = new URL(source);
  } catch {
    return json(res,400,{success:false,message:"URL tidak valid."});
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./,"");
  if (![...allowedHosts].some(h => host === h || host.endsWith("." + h))) {
    return json(res,400,{success:false,message:"Platform belum didukung."});
  }

  const endpoint =
    "https://ahm7xmakki.com/api/alldl?url=" +
    encodeURIComponent(source);

  try {
    const upstream = await fetch(endpoint, {
      headers: { "Accept":"application/json" },
      signal: AbortSignal.timeout(30000)
    });

    const data = await upstream.json();

    if (!upstream.ok || !data?.success) {
      return json(res,502,{
        success:false,
        message:data?.message || "Downloader gagal memproses URL."
      });
    }

    const media = data.mediaInfo || {};
    const qualities = Array.isArray(media.qualities) ? media.qualities : [];

    const candidates = [
      media.videoUrl,
      ...qualities.map(q => q?.url)
    ].filter(Boolean);

    const videoUrl =
      candidates.find(u => !/\.(m3u8|mpd)(?:$|[?#])/i.test(u)) ||
      candidates[0] ||
      "";

    if (!videoUrl) {
      return json(res,502,{
        success:false,
        message:"Tidak ada direct video URL yang dikembalikan."
      });
    }

    return json(res,200,{
      success:true,
      mediaInfo:{
        title: media.title || "Video",
        platform: media.platform || host,
        thumbnail: media.thumbnail || "",
        videoUrl
      }
    });
  } catch (err) {
    return json(res,502,{
      success:false,
      message:"Gagal menghubungi downloader.",
      detail: String(err?.message || err)
    });
  }
});

/*
  Redirect endpoint.
  It does NOT proxy the video through Render.
  The browser follows the redirect to the direct media URL.
*/
app.get("/download", async (req,res) => {
  const source = String(req.query.url || "").trim();

  if (!source) return res.status(400).send("URL wajib diisi.");

  try {
    const parsed = new URL(source);
    const host = parsed.hostname.toLowerCase().replace(/^www\./,"");

    if (![...allowedHosts].some(h => host === h || host.endsWith("." + h))) {
      return res.status(400).send("Platform belum didukung.");
    }

    const endpoint =
      "https://ahm7xmakki.com/api/alldl?url=" +
      encodeURIComponent(source);

    const upstream = await fetch(endpoint, {
      headers: { "Accept":"application/json" },
      signal: AbortSignal.timeout(30000)
    });

    const data = await upstream.json();
    if (!upstream.ok || !data?.success) {
      return res.status(502).send(data?.message || "Downloader gagal.");
    }

    const media = data.mediaInfo || {};
    const qualities = Array.isArray(media.qualities) ? media.qualities : [];
    const candidates = [media.videoUrl, ...qualities.map(q=>q?.url)].filter(Boolean);
    const videoUrl =
      candidates.find(u => !/\.(m3u8|mpd)(?:$|[?#])/i.test(u)) ||
      candidates[0];

    if (!videoUrl) return res.status(502).send("Direct video URL tidak tersedia.");

    return res.redirect(302, videoUrl);
  } catch (err) {
    return res.status(502).send("Gagal menghubungi downloader.");
  }
});

app.get("/health", (_req,res) => res.json({ok:true}));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DropVideo listening on ${PORT}`);
});
