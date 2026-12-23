import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { Search, ArrowLeft, MapPin, CalendarDays, Camera, LogOut, Users, X } from "lucide-react";
import "./style.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// All users share one Supabase account. Create this account once in Supabase Auth.
const SHARED_LOGIN_EMAIL = "neetwala1808@gmail.com";

function App() {
  const [session, setSession] = useState(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(true);
  const [seniors, setSeniors] = useState([]);
  const [photos, setPhotos] = useState({});
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("");
  const [place, setPlace] = useState("");
  const [selected, setSelected] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadDirectory();
  }, [session]);

  async function signIn(e) {
    e.preventDefault();
    setLoginError("");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: SHARED_LOGIN_EMAIL,
      password
    });
    if (error) setLoginError("That password didn't work. Please try again.");
    else setSession(data.session);
  }

  async function loadDirectory() {
    setLoading(true);
    const { data, error } = await supabase.from("seniors").select("*").order("name");
    if (error) setNotice("Couldn't load the directory. Check the Supabase setup.");
    else {
      setSeniors(data || []);
      const { data: photoRows } = await supabase
        .from("senior_photos")
        .select("id, senior_id, storage_path, created_at")
        .order("created_at", { ascending: false });
      const latest = {};
      for (const row of (photoRows || [])) {
        if (!latest[row.senior_id]) {
          const { data: signed } = await supabase.storage
            .from("senior-photos").createSignedUrl(row.storage_path, 3600);
          if (signed?.signedUrl) latest[row.senior_id] = signed.signedUrl;
        }
      }
      setPhotos(latest);
    }
    setLoading(false);
  }

  const years = useMemo(() => [...new Set(seniors.map(s => String(s.batch_year)))].sort((a,b) => b.localeCompare(a)), [seniors]);
  const places = useMemo(() => [...new Set(seniors.map(s => s.place).filter(Boolean))].sort(), [seniors]);
  const filtered = seniors.filter(s => {
    const matchesName = s.name.toLowerCase().includes(search.toLowerCase());
    return matchesName && (!year || String(s.batch_year) === year) && (!place || s.place === place);
  });

  async function uploadPhoto(e) {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    if (!file.type.startsWith("image/")) { setNotice("Please choose an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { setNotice("Please choose an image smaller than 5 MB."); return; }
    setUploading(true); setNotice("");
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${selected.id}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("senior-photos").upload(path, file, {
      cacheControl: "3600", upsert: false, contentType: file.type
    });
    if (uploadError) {
      setNotice("Photo upload failed. Please try again.");
    } else {
      const { error: rowError } = await supabase.from("senior_photos").insert({
        senior_id: selected.id, storage_path: path
      });
      if (rowError) setNotice("The photo uploaded but could not be linked. Contact the directory administrator.");
      else {
        setNotice("Photo added. Thank you for contributing!");
        await loadDirectory();
      }
    }
    setUploading(false);
    e.target.value = "";
  }

  async function logout() {
    await supabase.auth.signOut();
    setSelected(null);
    setPassword("");
  }

  if (!supabase) return <SetupMissing />;
  if (loading && !session) return <div className="center"><div className="spinner" /></div>;

  if (!session) return (
    <main className="login-wrap">
      <div className="login-card">
        <div className="mark"><Users size={22}/></div>
        <p className="eyebrow">COLLEGE COMMUNITY</p>
        <h1>Senior Directory</h1>
        <p className="muted">A shared space to find and remember our seniors.</p>
        <form onSubmit={signIn}>
          <label htmlFor="password">Directory password</label>
          <input id="password" type="password" autoComplete="current-password"
            placeholder="Enter shared password" value={password}
            onChange={e => setPassword(e.target.value)} required />
          {loginError && <p className="error">{loginError}</p>}
          <button className="primary full" type="submit">Enter directory</button>
        </form>
        <p className="tiny muted">Access is limited to people who have the shared password.</p>
      </div>
      <footer className="site-footer">Made by Anil</footer>
    </main>
  );

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><Users size={18}/></div><span>Senior Directory</span></div>
        <button className="icon-button" onClick={logout} title="Log out"><LogOut size={17}/></button>
      </header>

      {selected ? (
        <section className="profile">
          <button className="back-button" onClick={() => { setSelected(null); setNotice(""); }}>
            <ArrowLeft size={17}/> Back to directory
          </button>
          <div className="profile-card">
            <div className="profile-photo">
              {photos[selected.id] ? <img src={photos[selected.id]} alt={selected.name}/> :
                <div className="photo-placeholder"><Users size={38}/><span>No photo yet</span></div>}
            </div>
            <div className="profile-info">
              <p className="eyebrow">SENIOR PROFILE</p>
              <h1>{selected.name}</h1>
              <div className="meta"><span><MapPin size={16}/>{selected.place || "Place not added"}</span>
                <span><CalendarDays size={16}/>Batch {selected.batch_year}</span></div>
            </div>
            <div className="upload-area">
              <div><h3>Contribute a photograph</h3><p className="muted">Have a clear photo of this senior? Add it here.</p></div>
              <label className={`upload-button ${uploading ? "disabled" : ""}`}>
                <Camera size={17}/>{uploading ? "Uploading…" : "Choose photo"}
                <input type="file" accept="image/*" onChange={uploadPhoto} disabled={uploading}/>
              </label>
              <p className="tiny muted">Images only · Maximum 5 MB. Upload only with the person's permission.</p>
            </div>
          </div>
          {notice && <p className="notice">{notice}</p>}
        </section>
      ) : (
        <section className="directory">
          <div className="intro">
            <p className="eyebrow">THE COLLEGE COMMUNITY</p>
            <h1>Our Seniors</h1>
            <p className="muted">Find a senior by name, batch or place.</p>
          </div>
          <div className="filters">
            <div className="searchbox"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name…" /></div>
            <select value={year} onChange={e => setYear(e.target.value)}><option value="">All batches</option>{years.map(y => <option key={y}>{y}</option>)}</select>
            <select value={place} onChange={e => setPlace(e.target.value)}><option value="">All places</option>{places.map(p => <option key={p}>{p}</option>)}</select>
          </div>
          <div className="result-line"><span>{filtered.length} {filtered.length === 1 ? "senior" : "seniors"}</span>
            {(search || year || place) && <button className="clear-button" onClick={() => {setSearch("");setYear("");setPlace("");}}>Clear filters <X size={13}/></button>}
          </div>
          {loading ? <div className="center"><div className="spinner"/></div> :
            filtered.length ? <div className="senior-list">{filtered.map(s => (
              <button className="senior-row" key={s.id} onClick={() => {setSelected(s);setNotice("");}}>
                <div className="avatar">{photos[s.id] ? <img src={photos[s.id]} alt=""/> : <Users size={19}/>}</div>
                <div className="senior-details"><strong>{s.name}</strong><span>{s.place || "Place not added"} · Batch {s.batch_year}</span></div>
                <span className="chevron">›</span>
              </button>
            ))}</div> : <div className="empty"><Users size={27}/><strong>No seniors found</strong><span>Try changing your search or filters.</span></div>}
          {notice && <p className="notice">{notice}</p>}
        </section>
      )}
      <footer className="site-footer">Made by Anil</footer>
    </main>
  );
}

function SetupMissing() {
  return <main className="login-wrap"><div className="login-card"><h1>Almost ready</h1>
    <p className="muted">Add your Supabase project URL and publishable key to the environment settings before using the directory.</p>
  </div><footer className="site-footer">Made by Anil</footer></main>;
}

createRoot(document.getElementById("root")).render(<App />);
