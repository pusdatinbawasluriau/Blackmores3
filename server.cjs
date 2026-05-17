var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_vite = require("vite");
var DATA_FILE = import_path.default.join(process.cwd(), "data.json");
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  const initialData = {
    reports: [],
    settings: {
      appsScriptUrl: "",
      adminPassword: "268833"
    },
    outlets: [
      "AP. ASEAN 2",
      "AP. MANDIRI SMART",
      "AP. KELUARGA",
      "APOTEK KELUARGA 9",
      "AP. ASEAN 123",
      "NASWA BABY SHOP",
      "PT. DUTA INTIDAYA WATSONS LIVING WORLD PEKANBARU",
      "PT. DUTA INTIDAYA WATSONS MALL SKA",
      "APOTEK KELUARGA 14",
      "CV. MARIGOLD PLUS_GROUP",
      "CV. MARIGOLD PLUS FRESH_GROUP",
      "PT. DINAMIKA BUAH NUSANTARA( SUDIRMAN)",
      "PT. DINAMIKA BUAH NUSANTARA (NANGKA)",
      "PT. SURIATAMA MAHKOTA KENCANA SUZUYAC BAGAN BATU",
      "AP. FARHAN",
      "BUDIMAN ARIFIN",
      "BS. HANAMI BABY STORE"
    ].map((name) => ({ name })),
    pas: [
      "ATRINA WATI",
      "ARI FEBRINA",
      "RATNA DEWITA",
      "DIANA PERTIWI",
      "ELVIRA SHAFITRI",
      "NANDA ALADYARA",
      "SOYAN",
      "ELYA PUJA UTAMI",
      "LOLA PRANSISKA",
      "MAYA SOPA",
      "VACANT",
      "TRIANTI ANING TIAS"
    ].map((name) => ({ name })),
    paTargets: {},
    categories: [
      "BEAUTY",
      "CARDIO HEALTH",
      "EVERYDAY HEALTH",
      "IMMUNITY",
      "KIDS HEALTH",
      "SPECIAL CARE",
      "WOMEN'S HEALTH"
    ].map((name) => ({ name })),
    products: []
  };
  let data = { ...initialData };
  if (import_fs.default.existsSync(DATA_FILE)) {
    try {
      const savedData = JSON.parse(import_fs.default.readFileSync(DATA_FILE, "utf-8"));
      data = { ...initialData, ...savedData };
      if (data.reports) {
        data.reports = data.reports.map((r, idx) => ({
          ...r,
          id: r.id || Date.now() + idx
        }));
      }
      if (data.outlets) {
        data.outlets = data.outlets.map((o) => typeof o === "string" ? { name: o } : o);
      }
      if (data.pas) {
        data.pas = data.pas.map((p) => typeof p === "string" ? { name: p } : p);
      }
      if (data.categories) {
        data.categories = data.categories.map((c) => typeof c === "string" ? { name: c } : c);
      }
    } catch (e) {
      console.error("Error loading data file:", e);
    }
  }
  let lastSyncedAt = null;
  let isSyncing = false;
  const saveData = () => {
    try {
      import_fs.default.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
      console.error("Error saving data file:", e);
    }
  };
  const syncToSheets = async (action, payload) => {
    if (!data.settings.appsScriptUrl) {
      console.warn(`Sync skipped: No Apps Script URL configured for action ${action}`);
      return false;
    }
    try {
      console.log(`Syncing to Sheets: ${action}`);
      const response = await globalThis.fetch(data.settings.appsScriptUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload })
      });
      if (!response.ok) {
        console.error(`Sync failed for action ${action}. Status: ${response.status}`);
        const text = await response.text();
        if (text.includes("google-signin") || text.includes("Service Login")) {
          return { error: "Login required. Set 'Who has access' to 'Anyone' in Apps Script." };
        }
        return { error: `HTTP ${response.status}: ${text.substring(0, 50)}` };
      }
      lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
      return true;
    } catch (err) {
      console.error(`Sync to Sheets failed for action ${action}:`, err);
      return { error: String(err) };
    }
  };
  const loadFromSheets = async () => {
    if (!data.settings.appsScriptUrl) return false;
    if (isSyncing) return { error: "Sync already in progress" };
    isSyncing = true;
    try {
      console.log("Fetching data from Sheets...");
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15e3);
      const response = await globalThis.fetch(data.settings.appsScriptUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const remoteData = await response.json();
          if (remoteData) {
            if (remoteData.reports) {
              const normalizedReports = [];
              const rawReports = Array.isArray(remoteData.reports) ? remoteData.reports : [];
              rawReports.forEach((r, idx) => {
                if (!r.products && r.Product !== void 0) {
                  normalizedReports.push({
                    id: r.Id || r.id || `sheet-${Date.now()}-${idx}`,
                    date: r.Date || r.date,
                    outlet: r.Outlet || r.outlet,
                    paName: r.PA || r.paName || r.pa,
                    timestamp: r.Timestamp || r.timestamp,
                    products: [{
                      product: r.Product,
                      category: r.Category,
                      sold: parseInt(r.Sold) || 0,
                      stock: parseInt(r.Stock) || 0
                    }]
                  });
                } else {
                  normalizedReports.push({
                    ...r,
                    id: r.id || r.Id || `sheet-${Date.now()}-${idx}`,
                    products: Array.isArray(r.products) ? r.products : []
                  });
                }
              });
              data.reports = normalizedReports;
            }
            if (remoteData.outlets) {
              const uniqueOutlets = /* @__PURE__ */ new Map();
              remoteData.outlets.forEach((o) => {
                const normalized = typeof o === "string" ? { name: o } : o;
                if (normalized && normalized.name) uniqueOutlets.set(normalized.name, normalized);
              });
              data.outlets = Array.from(uniqueOutlets.values());
            }
            if (remoteData.pas) {
              const uniquePas = /* @__PURE__ */ new Map();
              remoteData.pas.forEach((p) => {
                const normalized = typeof p === "string" ? { name: p } : p;
                if (normalized && normalized.name) uniquePas.set(normalized.name, normalized);
              });
              data.pas = Array.from(uniquePas.values());
            }
            if (remoteData.paTargets) data.paTargets = remoteData.paTargets;
            if (remoteData.products) data.products = remoteData.products;
            if (remoteData.categories) {
              const uniqueCats = /* @__PURE__ */ new Map();
              remoteData.categories.forEach((c) => {
                const normalized = typeof c === "string" ? { name: c } : c;
                if (normalized && normalized.name) uniqueCats.set(normalized.name, normalized);
              });
              data.categories = Array.from(uniqueCats.values());
            }
            lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
            saveData();
            console.log("Successfully synced and normalized data FROM Google Sheets");
            return true;
          }
        } else {
          const text = await response.text();
          if (text.includes("google-signin") || text.includes("Service Login")) {
            return { error: "Login required. Set 'Who has access' to 'Anyone' in Apps Script deployment." };
          }
          return { error: "Response from Google was not JSON. Please verify your Apps Script URL." };
        }
      } else {
        return { error: `HTTP Error ${response.status}` };
      }
      return false;
    } catch (err) {
      if (err.name === "AbortError") return { error: "Connection timeout (15s)" };
      return { error: String(err) };
    } finally {
      isSyncing = false;
    }
  };
  setInterval(() => {
    if (data.settings.appsScriptUrl) {
      console.log("Running background auto-sync...");
      loadFromSheets();
    }
  }, 18e4);
  loadFromSheets();
  app.post("/api/login", (req, res) => {
    const { password } = req.body;
    if (password === data.settings.adminPassword) {
      res.json({ success: true, token: "mock-token-admin" });
    } else {
      res.status(401).json({ success: false, message: "Invalid password" });
    }
  });
  app.get("/api/data", (req, res) => {
    res.json({ ...data, lastSyncedAt, isSyncing });
  });
  app.post("/api/reports", (req, res) => {
    const report = {
      ...req.body,
      id: Date.now(),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    data.reports.push(report);
    saveData();
    syncToSheets("saveReport", report);
    res.json({ success: true, report });
  });
  app.put("/api/reports/:id", (req, res) => {
    const { id } = req.params;
    const updatedReport = req.body;
    const index = data.reports.findIndex((r) => r.id === parseInt(id));
    if (index > -1) {
      data.reports[index] = { ...data.reports[index], ...updatedReport };
      saveData();
      syncToSheets("updateReports", { reports: data.reports });
      res.json({ success: true, report: data.reports[index] });
    } else {
      res.status(404).json({ success: false, message: "Report not found" });
    }
  });
  app.delete("/api/reports/:id", async (req, res) => {
    const { id } = req.params;
    const initialCount = data.reports.length;
    data.reports = data.reports.filter((r) => String(r.id) !== String(id));
    if (data.reports.length < initialCount) {
      saveData();
      const syncResult = await syncToSheets("updateReports", { reports: data.reports });
      if (typeof syncResult === "object" && syncResult.error) {
        console.error("Delete local success but sync failed:", syncResult.error);
        return res.status(200).json({
          success: true,
          warning: "Terhapus lokal tapi gagal update ke Google Sheets: " + syncResult.error
        });
      }
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "Laporan tidak ditemukan dengan ID: " + id });
    }
  });
  app.post("/api/settings", (req, res) => {
    const { appsScriptUrl, adminPassword } = req.body;
    if (appsScriptUrl !== void 0) data.settings.appsScriptUrl = appsScriptUrl;
    if (adminPassword !== void 0) data.settings.adminPassword = adminPassword;
    saveData();
    res.json({ success: true, settings: data.settings });
  });
  app.post("/api/outlets", (req, res) => {
    const { outlet } = req.body;
    if (outlet && outlet.trim()) {
      const name = outlet.trim();
      const existing = data.outlets.find((o) => o.name === name);
      if (!existing) data.outlets.push({ name });
      saveData();
      syncToSheets("updateOutlets", { outlets: data.outlets });
      res.json({ success: true });
    } else {
      res.status(400).json({ success: false, message: "Nama outlet wajib diisi" });
    }
  });
  app.delete("/api/outlets/:name", (req, res) => {
    const name = decodeURIComponent(req.params.name).trim();
    const originalCount = data.outlets.length;
    data.outlets = data.outlets.filter((o) => o.name.trim() !== name);
    if (data.outlets.length < originalCount) {
      saveData();
      syncToSheets("updateOutlets", { outlets: data.outlets });
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "Outlet tidak ditemukan" });
    }
  });
  app.put("/api/outlets/:name", (req, res) => {
    const name = decodeURIComponent(req.params.name).trim();
    const { newName } = req.body;
    const outlet = data.outlets.find((o) => o.name.trim() === name);
    if (outlet) {
      if (newName && newName.trim()) {
        const updatedName = newName.trim();
        outlet.name = updatedName;
        data.reports.forEach((r) => {
          if (String(r.outlet).trim() === name) r.outlet = updatedName;
        });
        saveData();
        syncToSheets("updateOutlets", { outlets: data.outlets });
        res.json({ success: true });
      } else {
        res.status(400).json({ success: false, message: "Nama baru wajib diisi" });
      }
    } else {
      res.status(404).json({ success: false, message: "Outlet tidak ditemukan" });
    }
  });
  app.post("/api/pas", (req, res) => {
    const { name, target } = req.body;
    if (name && name.trim()) {
      const trimmedName = name.trim();
      if (!data.pas.find((p) => p.name === trimmedName)) {
        data.pas.push({ name: trimmedName });
        if (target !== void 0) data.paTargets[trimmedName] = target;
        saveData();
        syncToSheets("updatePAs", { pas: data.pas, paTargets: data.paTargets });
      }
      res.json({ success: true });
    } else {
      res.status(400).json({ success: false, message: "Nama PA wajib diisi" });
    }
  });
  app.delete("/api/pas/:name", (req, res) => {
    const name = decodeURIComponent(req.params.name).trim();
    const originalCount = data.pas.length;
    data.pas = data.pas.filter((p) => p.name.trim() !== name);
    if (data.pas.length < originalCount) {
      delete data.paTargets[name];
      saveData();
      syncToSheets("updatePAs", { pas: data.pas, paTargets: data.paTargets });
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "PA tidak ditemukan" });
    }
  });
  app.put("/api/pas/:name", (req, res) => {
    const name = decodeURIComponent(req.params.name).trim();
    const { newName, target } = req.body;
    const pa = data.pas.find((p) => p.name.trim() === name);
    if (pa) {
      const updatedName = newName && newName.trim() ? newName.trim() : pa.name;
      if (newName && newName.trim() && updatedName !== pa.name) {
        pa.name = updatedName;
        if (data.paTargets[name] !== void 0) {
          data.paTargets[updatedName] = data.paTargets[name];
          delete data.paTargets[name];
        } else if (data.paTargets[pa.name] !== void 0) {
          data.paTargets[updatedName] = data.paTargets[pa.name];
          delete data.paTargets[pa.name];
        }
        data.reports.forEach((r) => {
          if (String(r.paName).trim() === name) r.paName = updatedName;
        });
      }
      if (target !== void 0) {
        data.paTargets[updatedName] = target;
      }
      saveData();
      syncToSheets("updatePAs", { pas: data.pas, paTargets: data.paTargets });
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "PA tidak ditemukan" });
    }
  });
  app.post("/api/categories", (req, res) => {
    const { name } = req.body;
    if (name && !data.categories.find((c) => c.name === name)) {
      data.categories.push({ name });
      saveData();
      syncToSheets("updateCatalog", { categories: data.categories, products: data.products });
      res.json({ success: true });
    } else {
      res.status(400).json({ success: false, message: "Category already exists" });
    }
  });
  app.delete("/api/categories/:name", (req, res) => {
    const name = decodeURIComponent(req.params.name);
    data.categories = data.categories.filter((c) => c.name !== name);
    data.products = data.products.filter((p) => p.category !== name);
    saveData();
    syncToSheets("updateCatalog", { categories: data.categories, products: data.products });
    res.json({ success: true });
  });
  app.post("/api/products", (req, res) => {
    const { name, category, price } = req.body;
    if (name && name.trim() && category) {
      const trimmedName = name.trim();
      const existing = data.products.find((p) => p.name === trimmedName);
      if (!existing) {
        data.products.push({ name: trimmedName, category, price: price || 0 });
        saveData();
        syncToSheets("updateCatalog", { categories: data.categories, products: data.products });
        res.json({ success: true });
      } else {
        res.status(400).json({ success: false, message: "Produk sudah ada" });
      }
    } else {
      res.status(400).json({ success: false, message: "Nama dan Kategori wajib diisi" });
    }
  });
  app.put("/api/products/:name", (req, res) => {
    const name = decodeURIComponent(req.params.name).trim();
    const { newName, category, price } = req.body;
    const product = data.products.find((p) => p.name.trim() === name);
    if (product) {
      let updatedName = product.name;
      if (newName && newName.trim()) {
        updatedName = newName.trim();
        data.reports.forEach((r) => {
          if (r.products) {
            r.products.forEach((rp) => {
              if (String(rp.product).trim() === name) rp.product = updatedName;
            });
          }
        });
        product.name = updatedName;
      }
      if (category) product.category = category;
      if (price !== void 0) product.price = price;
      saveData();
      syncToSheets("updateCatalog", { categories: data.categories, products: data.products });
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "Produk tidak ditemukan" });
    }
  });
  app.delete("/api/products/:name", (req, res) => {
    const name = decodeURIComponent(req.params.name).trim();
    const originalCount = data.products.length;
    data.products = data.products.filter((p) => p.name.trim() !== name);
    if (data.products.length < originalCount) {
      saveData();
      syncToSheets("updateCatalog", { categories: data.categories, products: data.products });
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "Produk tidak ditemukan" });
    }
  });
  app.post("/api/sync-all", async (req, res) => {
    try {
      const results = await Promise.all([
        syncToSheets("updateOutlets", { outlets: data.outlets }),
        syncToSheets("updatePAs", { pas: data.pas, paTargets: data.paTargets }),
        syncToSheets("updateCatalog", { categories: data.categories, products: data.products }),
        syncToSheets("updateReports", { reports: data.reports })
      ]);
      const errors = results.filter((r) => typeof r === "object" && r.error).map((r) => r.error);
      if (errors.length === 0 && results.every((r) => r === true)) {
        res.json({ success: true, message: "Sinkronisasi Berhasil!" });
      } else if (errors.length > 0) {
        res.status(500).json({ success: false, error: "Gagal: " + errors.join("; ") });
      } else {
        res.status(500).json({ success: false, error: "Beberapa proses sinkronisasi gagal tanpa pesan error spesifik." });
      }
    } catch (err) {
      res.status(500).json({ success: false, error: String(err) });
    }
  });
  app.post("/api/pull-all", async (req, res) => {
    try {
      const result = await loadFromSheets();
      if (result === true) res.json({ success: true, message: "Berhasil mengambil data terbaru!" });
      else if (typeof result === "object" && result.error) {
        res.status(500).json({ success: false, error: result.error });
      } else res.status(500).json({ success: false, error: "Gagal mengambil data. Periksa URL Apps Script." });
    } catch (err) {
      res.status(500).json({ success: false, error: String(err) });
    }
  });
  app.post("/api/settings/test-connection", async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ success: false, error: "URL is required" });
    try {
      const response = await globalThis.fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ test: true })
      });
      if (response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          res.json({ success: true, status: response.status });
        } else {
          const text = await response.text();
          if (text.includes("google-signin") || text.includes("Service Login")) {
            res.json({ success: false, error: "Login required. Set 'Who has access' to 'Anyone' in Apps Script." });
          } else {
            res.json({ success: false, error: "Response was not JSON. verify URL ends in /exec." });
          }
        }
      } else {
        res.json({ success: false, status: response.status, error: `HTTP ${response.status}` });
      }
    } catch (err) {
      res.status(500).json({ success: false, error: String(err) });
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => res.sendFile(import_path.default.join(distPath, "index.html")));
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
