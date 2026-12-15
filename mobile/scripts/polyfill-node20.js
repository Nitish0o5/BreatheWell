// Dev-only shim: Metro (Expo SDK 58) uses Promise.withResolvers, which needs Node >= 22.
// Preloaded via NODE_OPTIONS on Node 20. Delete this file after upgrading Node to 22.13+.
if (typeof Promise.withResolvers !== 'function') {
  Promise.withResolvers = function withResolvers() {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}
