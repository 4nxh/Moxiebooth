export default {
  server: {
    proxy: Object.fromEntries(
      ["/enhance", "/api"].map((k) => [k, "http://127.0.0.1:8765"]),
    ),
  },
};

