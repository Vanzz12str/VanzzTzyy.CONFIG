(() => {
  const $ = (id) => document.getElementById(id);
  const configured = window.PIYO_SUPABASE_URL && !window.PIYO_SUPABASE_URL.includes("PROJECT-ID") &&
    window.PIYO_SUPABASE_ANON_KEY && !window.PIYO_SUPABASE_ANON_KEY.startsWith("ISI_");
  let db = null, session = null, category = "popular", allProducts = [], editingImage = null;
  if (configured && window.supabase) db = window.supabase.createClient(window.PIYO_SUPABASE_URL, window.PIYO_SUPABASE_ANON_KEY);

  const safe = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => new Intl.NumberFormat("id-ID").format(n || 0);
  const isOwner = async () => {
    if (!db || !session) return false;
    const {data,error} = await db.from("owner_users").select("user_id").eq("user_id",session.user.id).maybeSingle();
    return !error && !!data;
  };
  async function loadProducts() {
    if (!db) { $("status").textContent = "Website belum terhubung ke Supabase. Ikuti README untuk mengaktifkannya."; return; }
    $("status").textContent = "Memuat koleksi...";
    const {data,error} = await db.from("products").select("*").eq("is_published",true).order("download_count",{ascending:false});
    if (error) { $("status").textContent = "Gagal memuat koleksi. Periksa pengaturan Supabase."; return; }
    allProducts = data || []; render();
  }
  function render() {
    const q = $("searchInput").value.trim().toLowerCase();
    let rows = allProducts.filter(p => (p.title+" "+(p.description||"")).toLowerCase().includes(q));
    if (category === "ffmax") rows = rows.filter(p=>p.category==="ffmax");
    if (category === "ff") rows = rows.filter(p=>p.category==="ff");
    if (category === "popular") rows = rows.sort((a,b)=>(b.download_count||0)-(a.download_count||0));
    $("products").innerHTML = rows.map(p => `<article class="product">
      <div class="cover">${p.image_url ? `<img src="${safe(p.image_url)}" alt="${safe(p.title)}" loading="lazy">` : `<span class="cover-placeholder">P</span>`}
      <span class="pill">${p.category==="ffmax"?"FF MAX":"FF BIASA"}</span></div>
      <div class="product-body"><h3>${safe(p.title)}</h3><p>${safe(p.description||"Tidak ada deskripsi.")}</p>
      <div class="product-foot"><span class="downloads">↓ ${fmt(p.download_count)} unduhan</span><a class="download" href="${safe(p.download_url)}" target="_blank" rel="noopener noreferrer" data-id="${safe(p.id)}">Buka link ↗</a></div></div></article>`).join("");
    $("resultCount").textContent = `${rows.length} konten`;
    $("status").textContent = "";
    $("empty").classList.toggle("hidden",rows.length!==0);
  }
  $("products").addEventListener("click", async e => {
    const a=e.target.closest("a[data-id]"); if(!a||!db)return;
    const {error}=await db.rpc("increment_download_count",{product_id:a.dataset.id});
    if(!error){const p=allProducts.find(x=>x.id===a.dataset.id);if(p)p.download_count=(p.download_count||0)+1;render();}
  });
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");category=b.dataset.category;render();
  }));
  $("searchInput").addEventListener("input",render);
  function modal(show){$("ownerModal").classList.toggle("hidden",!show);}
  $("ownerOpen").onclick=async()=>{modal(true); if(db){const {data}=await db.auth.getSession();session=data.session; if(await isOwner())showDashboard();}};
  $("closeModal").onclick=()=>modal(false);
  $("ownerModal").addEventListener("click",e=>{if(e.target===$("ownerModal"))modal(false);});
  function showDashboard(){ $("loginView").classList.add("hidden");$("dashboardView").classList.remove("hidden");loadManage();}
  function showLogin(){ $("dashboardView").classList.add("hidden");$("loginView").classList.remove("hidden");}
  $("loginForm").onsubmit=async e=>{
    e.preventDefault();$("loginMessage").textContent="";
    if(!db){$("loginMessage").textContent="Supabase belum dikonfigurasi.";return;}
    const {data,error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});
    if(error){$("loginMessage").textContent="Login gagal. Periksa email dan password.";return;}
    session=data.session;
    if(!(await isOwner())){await db.auth.signOut();session=null;$("loginMessage").textContent="Akun ini belum terdaftar sebagai owner.";return;}
    showDashboard();
  };
  $("logout").onclick=async()=>{await db.auth.signOut();session=null;showLogin();};
  async function loadManage(){
    const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
    if(error)return;
    $("manageList").innerHTML=(data||[]).map(p=>`<div class="manage-item"><span><b>${safe(p.title)}</b><br><span class="muted">${fmt(p.download_count)} unduhan</span></span><span class="manage-actions"><button data-edit="${safe(p.id)}">Edit</button><button data-delete="${safe(p.id)}">Hapus</button></span></div>`).join("")||'<span class="muted">Belum ada konten.</span>';
  }
  $("manageList").addEventListener("click",async e=>{
    const edit=e.target.closest("[data-edit]"), del=e.target.closest("[data-delete]");
    if(edit){const {data}=await db.from("products").select("*").eq("id",edit.dataset.edit).single();if(!data)return;
      $("productId").value=data.id;$("title").value=data.title;$("description").value=data.description||"";$("category").value=data.category;$("downloadUrl").value=data.download_url;editingImage=data.image_path||null;$("cancelEdit").classList.remove("hidden");$("saveProduct").textContent="Simpan perubahan";window.scrollTo({top:0,behavior:"smooth"});}
    if(del&&confirm("Hapus konten ini?")){const {error}=await db.from("products").delete().eq("id",del.dataset.delete);$("productMessage").textContent=error?"Gagal menghapus konten.":"Konten dihapus.";await loadManage();await loadProducts();}
  });
  $("cancelEdit").onclick=()=>resetForm();
  function resetForm(){$("productForm").reset();$("productId").value="";editingImage=null;$("cancelEdit").classList.add("hidden");$("saveProduct").textContent="Simpan konten";}
  $("productForm").onsubmit=async e=>{
    e.preventDefault();$("productMessage").textContent="";
    if(!db||!(await isOwner())){$("productMessage").textContent="Akses owner diperlukan.";return;}
    const id=$("productId").value;let image_url=null,image_path=editingImage;
    const file=$("imageFile").files[0];
    if(file){
      if(file.size>5*1024*1024){$("productMessage").textContent="Ukuran gambar maksimal 5 MB.";return;}
      if(!["image/jpeg","image/png","image/webp"].includes(file.type)){$("productMessage").textContent="Gunakan JPG, PNG, atau WebP.";return;}
      const path=`${session.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
      const up=await db.storage.from("product-images").upload(path,file,{upsert:false});
      if(up.error){$("productMessage").textContent="Upload gambar gagal. Periksa bucket dan izin storage.";return;}
      image_path=path;image_url=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
    } else if(id && editingImage){const old=await db.from("products").select("image_url").eq("id",id).single();image_url=old.data?.image_url||null;}
    const payload={title:$("title").value.trim(),description:$("description").value.trim(),category:$("category").value,download_url:$("downloadUrl").value.trim(),image_path,image_url,is_published:true};
    const result=id?await db.from("products").update(payload).eq("id",id):await db.from("products").insert(payload);
    if(result.error){$("productMessage").textContent="Gagal menyimpan. Periksa pengaturan database.";return;}
    $("productMessage").textContent="Konten berhasil disimpan.";resetForm();await loadManage();await loadProducts();
  };
  if(db){db.auth.getSession().then(({data})=>{session=data.session;});}
  loadProducts();
})();