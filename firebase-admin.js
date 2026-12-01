// Firebase Admin KabarMaung.my.id
(function () {
  "use strict";

  const cfg = {
    apiKey: "AIzaSyBU2psAD9gHH4OuMHoNlNJj7-9ayaw-1KM",
    authDomain: "kabarmaung-6c91a.firebaseapp.com",
    projectId: "kabarmaung-6c91a",
    storageBucket: "kabarmaung-6c91a.firebasestorage.app",
    messagingSenderId: "258853089",
    appId: "1:258853089:web:f22a5357edb9822b1e4fa0"
  };

  const OWNER = "Npdyq0Be6Og3WJ2KrrOROz0KORC3";
  const COL = "berita";

  if (!firebase.apps.length) firebase.initializeApp(cfg);

  const auth = firebase.auth();
  const db = firebase.firestore();

  let docs = [];
  let edit = null;

  const $ = id => document.getElementById(id);

  function esc(value) {
    return String(value || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function say(message) {
    const el = $("kmStatus");
    if (el) el.textContent = message;
  }

  function getTitle(d) {
    return d.title || d.judul || "";
  }

  function getCategory(d) {
    return d.category || d.kategori || "Persib";
  }

  function getExcerpt(d) {
    return d.excerpt || d.ringkasan || "";
  }

  function getBody(d) {
    const value = d.body || d.isi || "";

    if (Array.isArray(value)) return value.join("\n\n");
    return String(value);
  }

  function getStatus(d) {
    return d.status || "draft";
  }

  // Buka panel admin
  window.kmOpenAdmin = function () {
    $("kmBackdrop").classList.add("open");
    panel();
  };

  window.kmCloseAdmin = function () {
    $("kmBackdrop").classList.remove("open");
  };

  // Login admin
  window.kmLogin = async function () {
    try {
      const email = $("kmEmail").value.trim();
      const password = $("kmPass").value;

      if (!email || !password) {
        say("Email dan password wajib diisi.");
        return;
      }

      const result = await auth.signInWithEmailAndPassword(
        email,
        password
      );

      if (result.user.uid !== OWNER) {
        await auth.signOut();
        say("Akun ini bukan admin KabarMaung.");
        return;
      }

      await loadDocs();

    } catch (error) {
      say("Login gagal: " + error.message);
    }
  };

  // Logout
  window.kmLogout = async function () {
    await auth.signOut();
    docs = [];
    edit = null;
    panel();
  };

  // Berita baru
  window.kmReset = function () {
    edit = null;
    panel();
  };

  // Simpan berita
  window.kmSave = async function () {
    if (!auth.currentUser || auth.currentUser.uid !== OWNER) {
      say("Silakan login admin terlebih dahulu.");
      return;
    }

    const title = $("kmTitle").value.trim();
    const category = $("kmCat").value.trim() || "Persib";
    const excerpt = $("kmExcerpt").value.trim();
    const bodyText = $("kmBody").value.trim();
    const imageUrl = $("kmImage").value.trim();
    const status = $("kmStatusSelect").value;

    if (!title || !bodyText) {
      say("Judul dan isi berita wajib diisi.");
      return;
    }

    const paragraphs = bodyText
      .split(/\n\s*\n/)
      .map(p => p.trim())
      .filter(Boolean);

    const data = {
      // Format website
      title: title,
      category: category,
      excerpt: excerpt || bodyText.slice(0, 150),
      body: paragraphs,
      imageUrl: imageUrl,
      author: "Redaksi KabarMaung",
      status: status,
      time: "Baru saja",
      thumbClass: "thumb-blue",

      // Format data Indonesia
      judul: title,
      kategori: category,
      isi: paragraphs,

      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
      if (edit) {
        await db.collection(COL).doc(edit).set(data, {
          merge: true
        });
      } else {
        data.createdAt =
          firebase.firestore.FieldValue.serverTimestamp();

        await db.collection(COL).add(data);
      }

      edit = null;

      await loadDocs();
      await loadPublic();

      say("Berita berhasil disimpan.");

    } catch (error) {
      say("Gagal menyimpan berita: " + error.message);
    }
  };

  // Edit berita
  window.kmEdit = function (id) {
    const d = docs.find(x => x.id === id);

    if (!d) return;

    edit = id;
    panel();

    $("kmTitle").value = getTitle(d);
    $("kmCat").value = getCategory(d);
    $("kmExcerpt").value = getExcerpt(d);
    $("kmBody").value = getBody(d);
    $("kmImage").value = d.imageUrl || "";
    $("kmStatusSelect").value = getStatus(d);
  };

  // Hapus berita
  window.kmDelete = async function (id) {
    if (!auth.currentUser || auth.currentUser.uid !== OWNER) {
      say("Akses ditolak.");
      return;
    }

    if (!confirm("Yakin ingin menghapus berita ini?")) return;

    try {
      await db.collection(COL).doc(id).delete();

      if (edit === id) edit = null;

      await loadDocs();
      await loadPublic();

      say("Berita berhasil dihapus.");

    } catch (error) {
      say("Gagal menghapus: " + error.message);
    }
  };

  // Memuat daftar berita admin
  async function loadDocs() {
    if (!auth.currentUser || auth.currentUser.uid !== OWNER) {
      return;
    }

    try {
      const snapshot = await db.collection(COL).get();

      docs = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      panel();

    } catch (error) {
      say("Gagal memuat berita: " + error.message);
    }
  }

  // Tampilan panel admin
  function panel() {
    const p = $("kmPanel");

    if (!p) return;

    if (!auth.currentUser || auth.currentUser.uid !== OWNER) {
      p.innerHTML = `
        <h2>Admin KabarMaung</h2>

        <label>Email Admin</label>
        <input id="kmEmail" type="email"
          placeholder="Email admin">

        <label>Password</label>
        <input id="kmPass" type="password"
          placeholder="Password">

        <div class="kmAdminActions">
          <button onclick="kmLogin()">Login</button>
          <button class="secondary"
            onclick="kmCloseAdmin()">Tutup</button>
        </div>

        <p id="kmStatus" class="kmStatus"></p>
      `;
      return;
    }

    p.innerHTML = `
      <h2>Panel Admin KabarMaung</h2>

      <label>Judul Berita</label>
      <input id="kmTitle" placeholder="Judul berita">

      <label>Kategori</label>
      <input id="kmCat"
        placeholder="Persib / Liga 1 / Bobotoh">

      <label>Ringkasan</label>
      <textarea id="kmExcerpt"
        placeholder="Ringkasan berita"
        style="min-height:70px"></textarea>

      <label>Isi Berita</label>
      <textarea id="kmBody"
        placeholder="Isi berita. Pisahkan paragraf dengan baris kosong."></textarea>

      <label>URL Gambar (opsional)</label>
      <input id="kmImage" type="url"
        placeholder="https://alamat-gambar.jpg">

      <label>Status Berita</label>
      <select id="kmStatusSelect">
        <option value="draft">Draft</option>
        <option value="published">Terbit</option>
      </select>

      <div class="kmAdminActions">
        <button onclick="kmSave()">Simpan Berita</button>
        <button class="secondary"
          onclick="kmReset()">Berita Baru</button>
        <button class="secondary"
          onclick="kmLogout()">Logout</button>
        <button class="secondary"
          onclick="kmCloseAdmin()">Tutup</button>
      </div>

      <p id="kmStatus" class="kmStatus"></p>

      <hr>

      <h3>Daftar Berita (${docs.length})</h3>

      ${
        docs.length
          ? docs.map(d => `
              <div class="kmItem">
                <span>
                  ${esc(getTitle(d))}
                  · ${esc(getStatus(d))}
                </span>

                <div>
                  <button onclick="kmEdit('${esc(d.id)}')">
                    Edit
                  </button>

                  <button class="delete"
                    onclick="kmDelete('${esc(d.id)}')">
                    Hapus
                  </button>
                </div>
              </div>
            `).join("")
          : "<p>Belum ada berita.</p>"
      }
    `;
  }

  // Memuat berita terbit untuk halaman publik
  async function loadPublic() {
    try {
      const snapshot = await db.collection(COL)
        .where("status", "==", "published")
        .get();

      window.kmRemoteArticles = snapshot.docs.map(d => {
        const data = d.data();

        return {
          id: "fb-" + d.id,
          firebaseId: d.id,

          category: getCategory(data),
          title: getTitle(data),
          excerpt: getExcerpt(data),

          time: data.time || "Baru saja",
          author: data.author || "Redaksi KabarMaung",

          thumbClass: data.thumbClass || "thumb-blue",

          body: Array.isArray(data.body)
            ? data.body
            : Array.isArray(data.isi)
              ? data.isi
              : [data.body || data.isi || ""],

          imageUrl: data.imageUrl || ""
        };
      });

      if (window.kmRenderRemote) {
        window.kmRenderRemote();
      }

    } catch (error) {
      console.warn("Gagal memuat berita publik:", error);
    }
  }

  // Status login
  auth.onAuthStateChanged(async user => {
    if (user && user.uid !== OWNER) {
      await auth.signOut();
    }

    if (
      $("kmBackdrop") &&
      $("kmBackdrop").classList.contains("open")
    ) {
      panel();
    }
  });

  // Membuat modal admin
  document.body.insertAdjacentHTML(
    "beforeend",
    `
      <div class="kmAdminBackdrop" id="kmBackdrop"
        onclick="if(event.target===this)kmCloseAdmin()">

        <div class="kmAdminBox">
          <button class="kmClose"
            onclick="kmCloseAdmin()">✕</button>

          <div id="kmPanel"></div>
        </div>
      </div>
    `
  );

  // Muat berita publik
  loadPublic();

})();
