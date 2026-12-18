import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const categories = [
  {id:"triste",label:"Cuando estés triste",color:"#7b9fc9",star:"blue"},
  {id:"feliz",label:"Cuando estés feliz",color:"#e7c65e",star:"yellow"},
  {id:"miedo",label:"Cuando tengas miedo",color:"#9a83bb",star:"purple"},
  {id:"enojo",label:"Cuando estés enojado",color:"#c96d70",star:"red"},
  {id:"carino",label:"Cuando necesites cariño",color:"#df9eb6",star:"pink"},
  {id:"inseguro",label:"Cuando dudes de ti",color:"#83a88d",star:"green"},
  {id:"extranar",label:"Cuando me extrañes",color:"#dc9a61",star:"orange"},
  {id:"solo",label:"Cuando te sientas solo",color:"#8dc2d5",star:"sky"},
  {id:"confundido",label:"Cuando no sepas qué sientes",color:"#c9cbd0",star:"white"},
  {id:"motivado",label:"Cuando necesites motivación",color:"#d5b45e",star:"gold"}
];

let mode = "login";
let currentUser = null;
let openedIds = new Set();
let activeStar = null;
let isAdmin = false;

const $ = (id) => document.getElementById(id);
const authView = $("auth-view"), homeView = $("home-view");
const authMessage = $("auth-message");

function setMessage(el, message, good=false) {
  el.textContent = message;
  el.style.color = good ? "#57866b" : "#9a5960";
}
function categoryFor(id){ return categories.find(c=>c.id===id) || categories[0]; }
function escapeHtml(value=""){return value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

$("login-tab").addEventListener("click",()=>setMode("login"));
$("signup-tab").addEventListener("click",()=>setMode("signup"));
function setMode(next){
  mode=next;
  $("login-tab").classList.toggle("active",mode==="login");
  $("signup-tab").classList.toggle("active",mode==="signup");
  $("auth-submit").textContent=mode==="login"?"Entrar a mi universo":"Crear mi cuenta";
  $("password").autocomplete=mode==="login"?"current-password":"new-password";
  authMessage.textContent="";
}

$("auth-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const email=$("email").value.trim(), password=$("password").value;
  $("auth-submit").disabled=true;
  setMessage(authMessage,mode==="login"?"Entrando...":"Creando tu cuenta...",true);
  try{
    const result=mode==="login"
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password});
    if(result.error) throw result.error;
    if(mode==="signup" && !result.data.session){
      setMessage(authMessage,"Revisa tu correo para confirmar la cuenta y después inicia sesión.",true);
    } else if(result.data.user){
      currentUser=result.data.user;
      await showHome();
    }
  }catch(err){setMessage(authMessage,err.message || "No se pudo completar el acceso.");}
  finally{$("auth-submit").disabled=false;}
});

$("logout-btn").addEventListener("click",async()=>{
  await supabase.auth.signOut();
  currentUser=null;homeView.classList.add("hidden");authView.classList.remove("hidden");
  $("logout-btn").classList.add("hidden");$("user-label").textContent="";
});

async function showHome(){
  authView.classList.add("hidden");homeView.classList.remove("hidden");
  $("logout-btn").classList.remove("hidden");
  $("user-label").textContent=currentUser.email;
  await loadProfile();
  renderFeelings();
  await refreshStars();
}
async function loadProfile(){
  const {data,error}=await supabase.from("profiles").select("role").eq("id",currentUser.id).maybeSingle();
  if(error){console.warn(error.message);return;}
  isAdmin=data?.role==="admin";
  $("admin-open").classList.toggle("hidden",!isAdmin);
}
function renderFeelings(){
  $("feelings-list").innerHTML=categories.map(c=>`
    <button class="feeling-button" type="button" data-category="${c.id}">
      <span class="color-dot" style="background:${c.color}"></span>${c.label}
    </button>`).join("");
  $("star-category").innerHTML=categories.map(c=>`<option value="${c.id}">${c.label}</option>`).join("");
  $("feelings-list").querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>openCategory(btn.dataset.category)));
}
function renderJar(stars){
  const jar=$("jar-stars");
  const palette={blue:"#7699c6",yellow:"#e5c45b",purple:"#9c83bd",red:"#c96d70",pink:"#dfa1b8",green:"#83a88d",orange:"#dc9a61",sky:"#8dc2d5",white:"#d9dce3",gold:"#d5b45e"};
  const visible=(stars||[]).slice(0,120);
  jar.innerHTML=visible.map((s,i)=>{
    // Distribución seudoaleatoria estable: se amontonan y se superponen, no forman filas.
    let seed=0; for(const ch of String(s.id||i)) seed=(seed*31+ch.charCodeAt(0))>>>0;
    const x=12+(seed%76), y=14+((seed>>>7)%70), rot=((seed>>>13)%100)-50;
    const size=34+((seed>>>19)%25);
    const color=palette[s.color]||palette.blue;
    return `<button class="jar-star" type="button" data-category="${s.category}" title="${escapeHtml(categoryFor(s.category).label)}" aria-label="Abrir una estrella" style="--x:${x}%;--y:${y}%;--rot:${rot}deg;--size:${size}px;--fallback:${color};z-index:${i+1}"><img src="assets/stars/${s.color}.png" alt="" onerror="this.style.display='none';this.parentElement.classList.add('star-fallback')"></button>`;
  }).join("");
  jar.querySelectorAll(".jar-star").forEach(btn=>btn.addEventListener("click",()=>openCategory(btn.dataset.category)));
}
async function refreshStars(){
  const {data:stars,error}=await supabase.from("stars").select("id,category,color,message,is_activity,created_at").eq("active",true).order("created_at",{ascending:true});
  if(error){console.error(error);return;}
  const {data:opened,error:openError}=await supabase.from("star_openings").select("star_id,opened_at,stars(id,category,color,message,is_activity)").eq("user_id",currentUser.id).order("opened_at",{ascending:false});
  if(openError)console.error(openError);
  openedIds=new Set((opened||[]).map(x=>x.star_id));
  const available=(stars||[]).filter(s=>!openedIds.has(s.id));
  $("available-count").textContent=`${available.length} disponibles`;
  $("opened-count").textContent=`${openedIds.size} abiertas`;
  renderJar(available);
  renderHistory(opened||[]);
  $("feelings-list").querySelectorAll("button").forEach(btn=>{
    const count=available.filter(s=>s.category===btn.dataset.category).length;
    btn.disabled=count===0;
    btn.style.opacity=count===0?".48":"1";
    btn.title=`${count} estrellas disponibles`;
  });
  $("empty-note").classList.toggle("hidden",available.length>0);
  if(isAdmin)await renderAdminList();
}
function renderHistory(opened){
  if(!opened.length){$("history-list").innerHTML='<p class="muted">Todavía no has abierto ninguna estrella.</p>';return;}
  $("history-list").innerHTML=opened.map(item=>{
    const s=item.stars, c=categoryFor(s?.category);
    return `<span class="history-item"><span style="color:${c.color}">✦</span> ${escapeHtml(c.label.replace("Cuando ",""))} · ${new Date(item.opened_at).toLocaleDateString("es-MX")}</span>`;
  }).join("");
}
async function openCategory(category){
  const {data,error}=await supabase.from("stars").select("id,category,color,message,is_activity").eq("active",true).eq("category",category).order("created_at",{ascending:true});
  if(error){alert("No se pudieron cargar las estrellas.");return;}
  const available=(data||[]).filter(s=>!openedIds.has(s.id));
  if(!available.length){$("empty-note").classList.remove("hidden");return;}
  const star=available[Math.floor(Math.random()*available.length)];
  const {error:insertError}=await supabase.from("star_openings").insert({user_id:currentUser.id,star_id:star.id});
  if(insertError){alert(insertError.message);return;}
  activeStar=star;
  const c=categoryFor(star.category);
  $("modal-category").textContent=c.label;
  $("modal-message").textContent=star.message;
  $("modal-title").textContent=star.is_activity?"Una pequeña idea para nosotros":"Una estrella para ti";
  $("message-modal").classList.remove("hidden");
  await refreshStars();
}
function closeModal(){$("message-modal").classList.add("hidden");activeStar=null;}
$("modal-close").addEventListener("click",closeModal);
$("modal-done").addEventListener("click",closeModal);
$("message-modal").querySelector("[data-close]").addEventListener("click",closeModal);

$("admin-open").addEventListener("click",()=>{$("admin-view").classList.remove("hidden");renderAdminList();});
$("admin-close").addEventListener("click",()=>$("admin-view").classList.add("hidden"));
$("star-cancel").addEventListener("click",resetStarForm);
$("star-form").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!isAdmin)return;
  const id=$("star-id").value;
  const category=$("star-category").value;
  const isActivity=$("star-activity").checked;
  if(isActivity && category!=="extranar"){setMessage($("admin-message"),"Las actividades solo pueden estar en «Cuando me extrañes».");return;}
  const payload={category,color:$("star-color").value,message:$("star-message").value.trim(),is_activity:isActivity,active:true};
  const query=id?supabase.from("stars").update(payload).eq("id",id):supabase.from("stars").insert(payload);
  const {error}=await query;
  if(error){setMessage($("admin-message"),error.message);return;}
  setMessage($("admin-message"),"Estrella guardada.",true);resetStarForm();await refreshStars();
});
function resetStarForm(){$("star-id").value="";$("star-message").value="";$("star-activity").checked=false;$("star-color").value="blue";}
async function renderAdminList(){
  const {data,error}=await supabase.from("stars").select("id,category,color,message,is_activity,active").order("created_at",{ascending:false});
  if(error){$("admin-list").textContent=error.message;return;}
  $("admin-list").innerHTML=(data||[]).map(s=>`<div class="admin-row"><p><strong>${escapeHtml(categoryFor(s.category).label)}</strong><small>${escapeHtml(s.message.slice(0,105))}${s.message.length>105?"…":""}</small></p><div><button data-edit="${s.id}">Editar</button> <button data-delete="${s.id}">Eliminar</button></div></div>`).join("")||'<p class="muted">Aún no has agregado estrellas.</p>';
  $("admin-list").querySelectorAll("[data-edit]").forEach(btn=>btn.addEventListener("click",()=>editStar(data.find(s=>s.id===btn.dataset.edit))));
  $("admin-list").querySelectorAll("[data-delete]").forEach(btn=>btn.addEventListener("click",()=>deleteStar(btn.dataset.delete)));
}
function editStar(s){$("star-id").value=s.id;$("star-category").value=s.category;$("star-color").value=s.color;$("star-message").value=s.message;$("star-activity").checked=s.is_activity;window.scrollTo({top:0,behavior:"smooth"});}
async function deleteStar(id){if(!confirm("¿Eliminar esta estrella? Los registros históricos se conservarán."))return;const {error}=await supabase.from("stars").update({active:false}).eq("id",id);if(error){setMessage($("admin-message"),error.message);return;}await refreshStars();}

const {data:{session}}=await supabase.auth.getSession();
if(session?.user){currentUser=session.user;await showHome();}
supabase.auth.onAuthStateChange(async(_event,session)=>{
  if(session?.user && !currentUser){currentUser=session.user;await showHome();}
  if(!session){currentUser=null;homeView.classList.add("hidden");authView.classList.remove("hidden");}
});
