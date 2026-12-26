// The app saves files with `a.download = name; a.href = blob:…; a.click()` and
// revokes the URL on the next line, so the blob is remembered when the URL is
// made and picked up synchronously at the click.
export function installBlobDownloads(win, save, onError) {
  const blobs = new Map();
  const { URL } = win;
  const create = URL.createObjectURL.bind(URL);
  const revoke = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (obj) => { const url = create(obj); blobs.set(url, obj); return url; };
  URL.revokeObjectURL = (url) => { blobs.delete(url); revoke(url); };
  const proto = win.HTMLAnchorElement.prototype;
  const click = proto.click;
  proto.click = function () {
    const blob = this.download && blobs.get(this.href);
    if (!blob) return click.call(this);
    const name = this.download.replace(/[/\\]/g, '-');
    Promise.resolve(save(name, blob)).catch((err) => {
      // Closing the share sheet is not a failure.
      if (!/cancel/i.test(String((err && err.message) || err))) onError(err);
    });
    return undefined;
  };
}
