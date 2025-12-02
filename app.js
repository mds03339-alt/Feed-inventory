/* Feed Shop — app.js
   - Uses localStorage key: feedshop_v2
   - SHA-256 hashing for passwords using SubtleCrypto
*/

/* ---------- Storage helpers ---------- */
const STORAGE_KEY = "feedshop_v2";

let DB = {
  products: [],
  customers: [],
  sales: [],
  users: [],
  settings: { shopName: "Feed Shop", shopLogo: "", lowThreshold: 10 }
};

function loadDB(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw){
    try{ DB = JSON.parse(raw); }
    catch(e){ console.error("Invalid DB", e); saveDB(); }
  } else {
    seedDefaults();
  }
}
function saveDB(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
  renderAll();
}
function seedDefaults(){
  DB.users = [
    // passwords hashed for 'owner123' and 'staff123' using sha256 at first run below
  ];
  DB.products = [];
  DB.customers = [];
  DB.sales = [];
  DB.settings = { shopName: "Feed Shop", shopLogo: "", lowThreshold: 10 };
  // create default users (hashed)
  (async ()=>{
    const ownerHash = await sha256("owner123");
    const staffHash = await sha256("staff123");
    DB.users = [{email:"owner@shop", pass: ownerHash, role:"owner"}, {email:"staff@shop", pass: staffHash, role:"staff"}];
    saveDB();
  })();
}

/* ---------- Crypto SHA-256 ---------- */
async function sha256(str){
  const enc = new TextEncoder();
  const data = enc.encode(str);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return hex(hash);
}
function hex(buffer){
  const h = Array.from(new Uint8Array(buffer)).map(b=>b.toString(16).padStart(2,'0')).join('');
  return h;
}

/* ---------- UI shortcuts ---------- */
const qs = s=>document.querySelector(s);
const qsa = s=>Array.from(document.querySelectorAll(s));

/* ---------- Auth ---------- */
let currentUser = null;
function login(email, pass){
  return sha256(pass).then(h=>{
    const user = DB.users.find(u=>u.email===email && u.pass===h);
    if(!user) throw "Invalid credentials";
    currentUser = user;
    qs("#currentUser").innerText = user.email + " ("+user.role+")";
    qs("#logoutBtn").classList.remove("hidden");
    qs("#authArea").innerHTML = `<div class="small muted">Logged in as ${user.email} (${user.role})</div>`;
    qs("#userRoleBadge").innerText = user.role;
    renderAll();
  });
}
function logout(){
  currentUser = null;
  qs("#currentUser").innerText = "Guest";
  qs("#logoutBtn").classList.add("hidden");
  qs("#authArea").innerHTML = `<button id="loginOpen" class="btn small">Login</button>`;
  attachAuthOpen();
  renderAll();
}

/* ---------- Boot & Bind ---------- */
loadDB();

/* Elements */
const pages = qsa(".page");
function showPage(id){
  pages.forEach(p=>p.classList.add("hidden"));
  qs(`#${id}`).classList.remove("hidden");
  qsa(".menu-btn").forEach(b=>b.classList.remove("active"));
  qsa(`.menu-btn[data-show="${id}"]`)[0].classList.add("active");
  qs("#pageTitle").innerText = id.charAt(0).toUpperCase()+id.slice(1);
}

/* Menu clicks */
qsa(".menu-btn").forEach(b=>{
  b.addEventListener("click", ()=> showPage(b.dataset.show));
});

/* Login UI open */
function attachAuthOpen(){
  const btn = qs("#loginOpen");
  if(btn) btn.addEventListener("click", ()=> showPage('users'));
}
attachAuthOpen();

/* Logout */
qs("#logoutBtn").addEventListener("click", ()=> logout());

/* Save threshold */
qs("#saveThresholdBtn").addEventListener("click", ()=>{
  const v = parseFloat(qs("#globalThreshold").value || DB.settings.lowThreshold || 0);
  DB.settings.lowThreshold = v;
  saveDB();
});

/* Add product */
qs("#addProductBtn").addEventListener("click", ()=>{
  const name = qs("#p_name").value.trim();
  const company = qs("#p_company").value;
  const cost = parseFloat(qs("#p_cost").value || 0);
  const price = parseFloat(qs("#p_price").value || 0);
  const stock = parseFloat(qs("#p_stock").value || 0);
  const threshold = parseFloat(qs("#p_threshold").value || 0);
  if(!name){ alert("প্রোডাক্ট নাম দিন"); return; }
  const id = Date.now().toString(36);
  DB.products.push({id,name,company,cost,price,stock,threshold});
  saveDB();
  // clear
  ["#p_name","#p_cost","#p_price","#p_stock","#p_threshold"].forEach(s=>qs(s).value="");
});

/* Add customer */
qs("#addCustomerBtn").addEventListener("click", ()=>{
  const name = qs("#c_name").value.trim();
  const phone = qs("#c_phone").value.trim();
  const due = parseFloat(qs("#c_due").value || 0);
  if(!name){ alert("নাম দিন"); return; }
  DB.customers.push({id:Date.now().toString(36), name, phone, due});
  saveDB();
  ["#c_name","#c_phone","#c_due"].forEach(s=>qs(s).value="");
});

/* Create user */
qs("#createUserBtn").addEventListener("click", async ()=>{
  const email = qs("#new_email").value.trim();
  const pass = qs("#new_pass").value;
  const role = qs("#new_role").value;
  if(!email||!pass){ alert("Email & password লাগবে"); return; }
  if(DB.users.find(u=>u.email===email)){ alert("User already exists"); return; }
  const h = await sha256(pass);
  DB.users.push({email,pass:h,role});
  saveDB();
  qs("#new_email").value=""; qs("#new_pass").value="";
});

/* Login button */
qs("#loginBtn").addEventListener("click", ()=>{
  const email = qs("#u_email").value.trim();
  const pass = qs("#u_pass").value;
  login(email, pass).then(()=>{
    alert("Login successful");
    showPage("dashboard");
  }).catch(e=> alert("Login failed"));
});

/* Add sample data */
function addSampleData(){
  if(DB.products.length>0){ if(!confirm("Already have products. Add sample anyway?")) return; }
  DB.products.push(
    {id:"p1",name:"Aftab Grower",company:"Aftab",cost:30,price:38,stock:150,threshold:20},
    {id:"p2",name:"CP Starter",company:"CP",cost:28,price:35,stock:90,threshold:15},
    {id:"p3",name:"Mega Layer",company:"Mega",cost:32,price:40,stock:60,threshold:10}
  );
  DB.customers.push({id:"c1",name:"Rahim",phone:"01710000000",due:0});
  DB.customers.push({id:"c2",name:"Karim",phone:"01720000000",due:200});
  saveDB();
}

/* Record Sale */
qs("#recordSaleBtn").addEventListener("click", ()=>{
  const pid = qs("#saleProduct").value;
  const cid = qs("#saleCustomer").value;
  const qty = parseFloat(qs("#saleQty").value || 0);
  const paid = qs("#salePaid").value;
  const date = qs("#saleDate").value || new Date().toISOString().slice(0,10);
  if(!pid || qty<=0){ alert("Product & qty দাও"); return; }
  const prod = DB.products.find(p=>p.id===pid);
  if(!prod) return alert("Invalid product");
  if(prod.stock < qty){ return alert("স্টক পর্যাপ্ত নেই"); }
  const total = qty * prod.price;
  const profit = qty * (prod.price - (prod.cost||0));
  prod.stock = +(prod.stock - qty);
  const cust = DB.customers.find(c=>c.id===cid) || {id:null,name:"Walk-in",phone:""};
  if(paid==="due" && cust.id) cust.due = +( (cust.due||0) + total );
  const sale = { id: Date.now().toString(36), date, productId: prod.id, productName: prod.name, qty, total, customerId: cust.id, customerName: cust.name, paid, profit};
  DB.sales.push(sale);
  saveDB();
  alert("Sale recorded: ৳"+total.toFixed(2));
});

/* Quick sell & print */
qs("#quickSellBtn").addEventListener("click", ()=>{
  const pid = qs("#quickProduct").value;
  const cid = qs("#quickCustomer").value;
  const qty = parseFloat(qs("#quickQty").value || 0);
  const paid = qs("#quickPaid").value;
  if(!pid || qty<=0) return alert("Product & qty দিন");
  // populate sale form and call record
  qs("#saleProduct").value = pid;
  qs("#saleCustomer").value = cid || "";
  qs("#saleQty").value = qty;
  qs("#salePaid").value = paid;
  qs("#saleDate").value = new Date().toISOString().slice(0,10);
  qs("#recordSaleBtn").click();
  // last sale
  const last = DB.sales[DB.sales.length-1];
  printInvoice(last);
  qs("#quickQty").value="";
});

/* Print invoice */
function printInvoice(sale){
  if(!sale){ alert("No sale to print"); return; }
  const html = `
    <div style="font-family:Arial;padding:12px">
      <h2>${DB.settings.shopName}</h2>
      <div>Date: ${sale.date}</div>
      <div>Invoice ID: ${sale.id}</div>
      <hr/>
      <div><strong>Product:</strong> ${sale.productName}</div>
      <div><strong>Qty (kg):</strong> ${sale.qty}</div>
      <div><strong>Total:</strong> ৳ ${sale.total.toFixed(2)}</div>
      <div><strong>Customer:</strong> ${sale.customerName || 'Walk-in'}</div>
      <hr/>
      <div>Thanks for buying!</div>
    </div>
  `;
  const w = window.open("","_blank");
  w.document.write(html);
  w.document.close();
  w.print();
}

/* Export CSV helpers */
function toCSV(rows, headers){
  const esc = v => `"${String(v===null||v===undefined?"":v).replace(/"/g,'""')}"`;
  return headers.join(",") + "\n" + rows.map(r=> headers.map(h=>esc(r[h])).join(",")).join("\n");
}
function download(filename, content, type='text/csv'){
  const blob = new Blob([content], {type});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

/* Export product CSV */
qs("#exportProdCSV").addEventListener("click", ()=>{
  const rows = DB.products.map(p=>({id:p.id,name:p.name,company:p.company,cost:p.cost,price:p.price,stock:p.stock,threshold:p.threshold}));
  const csv = toCSV(rows, ["id","name","company","cost","price","stock","threshold"]);
  download("products.csv", csv);
});

/* Export sales CSV */
qs("#exportSalesCSV").addEventListener("click", ()=>{
  const rows = DB.sales.map(s=>({date:s.date,product:s.productName,customer:s.customerName,qty:s.qty,total:s.total,paid:s.paid,profit:s.profit}));
  const csv = toCSV(rows, ["date","product","customer","qty","total","paid","profit"]);
  download("sales.csv", csv);
});

/* Export JSON */
qs("#exportBtn").addEventListener("click", ()=>{
  const data = { products: DB.products, customers: DB.customers, sales: DB.sales, users: DB.users, settings: DB.settings, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data,null,2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `feedshop-backup-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.json`;
  a.click();
});

/* Download sample */
qs("#downloadSample").addEventListener("click", ()=>{
  const sample = { products:[{id:"s1",name:"Sample Feed",company:"Aftab",cost:30,price:40,stock:100,threshold:10}], customers:[{id:"sc1",name:"Sample Cust",phone:"01700000000",due:0}], sales:[], users:[{email:"owner@shop",pass:"",role:"owner"}], settings:DB.settings };
  const blob = new Blob([JSON.stringify(sample,null,2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "feedshop-sample.json";
  a.click();
});

/* Import JSON file */
qs("#importBtn").addEventListener("click", ()=> qs("#importFile").click());
qs("#importFile").addEventListener("change", (e)=>{
  const f = e.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = function(ev){
    try{
      const imported = JSON.parse(ev.target.result);
      if(imported.products) DB.products = DB.products.concat(imported.products.map(p=>({...p, id: p.id || Date.now().toString(36)})));
      if(imported.customers) DB.customers = DB.customers.concat(imported.customers.map(c=>({...c, id: c.id || Date.now().toString(36)})));
      if(imported.sales) DB.sales = DB.sales.concat(imported.sales.map(s=>({...s, id: s.id || Date.now().toString(36)})));
      if(imported.users) {
        imported.users.forEach(u=> { if(!DB.users.find(x=>x.email===u.email)) DB.users.push(u); });
      }
      saveDB();
      alert("Import complete");
    }catch(err){ alert("Invalid file"); }
  };
  reader.readAsText(f);
});

/* Sales list toggle */
qs("#showSalesListBtn").addEventListener("click", ()=> {
  const el = qs("#salesListCard");
  el.style.display = el.style.display === "none" ? "block" : "block";
});

/* Generate reports */
qs("#genDaily").addEventListener("click", ()=>{
  const date = qs("#r_date").value || new Date().toISOString().slice(0,10);
  const rows = DB.sales.filter(s=>s.date===date);
  const area = qs("#dailyReportArea");
  if(rows.length===0){ area.innerHTML = `<div class="small muted">No sales on ${date}</div>`; return; }
  let html = `<table><thead><tr><th>Date</th><th>Product</th><th>Qty</th><th>Total</th><th>Profit</th></tr></thead><tbody>`;
  let tot=0, pr=0;
  rows.forEach(r=>{ html += `<tr><td>${r.date}</td><td>${r.productName}</td><td>${r.qty}</td><td>৳${r.total.toFixed(2)}</td><td>৳${r.profit.toFixed(2)}</td></tr>`; tot+=r.total; pr+=r.profit; });
  html += `</tbody></table><div style="margin-top:8px"><strong>Total: ৳${tot.toFixed(2)}</strong>&nbsp;<strong>Profit: ৳${pr.toFixed(2)}</strong></div>`;
  area.innerHTML = html;
});
qs("#printDaily").addEventListener("click", ()=> printHTML("Daily Report", qs("#dailyReportArea").innerHTML));

qs("#genMonthly").addEventListener("click", ()=>{
  const v = qs("#r_month").value;
  if(!v) return alert("Select month");
  const [y,m] = v.split("-");
  const rows = DB.sales.filter(s=> {
    const d = new Date(s.date);
    return d.getFullYear()===+y && (d.getMonth()+1)===+m;
  });
  let html = `<table><thead><tr><th>Date</th><th>Product</th><th>Qty</th><th>Total</th></tr></thead><tbody>`;
  let tot=0;
  rows.forEach(r=>{ html += `<tr><td>${r.date}</td><td>${r.productName}</td><td>${r.qty}</td><td>৳${r.total.toFixed(2)}</td></tr>`; tot+=r.total; });
  html += `</tbody></table><div style="margin-top:8px"><strong>Monthly Total: ৳${tot.toFixed(2)}</strong></div>`;
  qs("#monthlyReportArea").innerHTML = html;
});
qs("#printMonthly").addEventListener("click", ()=> printHTML("Monthly Report", qs("#monthlyReportArea").innerHTML));

qs("#genPL").addEventListener("click", ()=>{
  const from = qs("#pl_from").value; const to = qs("#pl_to").value;
  if(!from||!to) return alert("Select from & to");
  const rows = DB.sales.filter(s=> s.date >= from && s.date <= to );
  let salesTotal=0, profitTotal=0;
  rows.forEach(r=>{ salesTotal += r.total; profitTotal += r.profit; });
  qs("#plArea").innerHTML = `<div class="small muted">From ${from} to ${to}</div><div style="margin-top:8px"><strong>Sales: ৳${salesTotal.toFixed(2)}</strong>&nbsp;<strong>Profit: ৳${profitTotal.toFixed(2)}</strong></div>`;
});

/* Print helper */
function printHTML(title, content){
  const w = window.open("","_blank");
  w.document.write(`<html><head><meta charset="utf-8"><title>${title}</title></head><body>${content}</body></html>`);
  w.document.close();
  w.print();
}

/* Render all UI from DB */
function renderAll(){
  // header shop name
  qs("#shopName").innerText = DB.settings.shopName || "Feed Shop";
  if(DB.settings.shopLogo) { qs("#shopLogo").src = DB.settings.shopLogo; qs("#shopLogo").classList.remove("hidden"); }
  // stats
  qs("#statCount").innerText = DB.products.length;
  const totalStock = DB.products.reduce((a,p)=>a + (p.stock||0), 0);
  qs("#statStock").innerText = totalStock.toFixed(2) + " kg";
  const today = new Date().toISOString().slice(0,10);
  const todaySales = DB.sales.filter(s=>s.date===today).reduce((a,s)=>a+s.total,0);
  qs("#statToday").innerText = "৳" + todaySales.toFixed(2);
  const totalDue = DB.customers.reduce((a,c)=>a + (c.due||0),0);
  qs("#statDue").innerText = "৳" + totalDue.toFixed(2);

  // products table
  const tbody = qs("#productsTable tbody"); tbody.innerHTML = "";
  const filter = qs("#filterCompany").value.trim().toLowerCase();
  DB.products.filter(p=> !filter || p.company.toLowerCase().includes(filter) || p.name.toLowerCase().includes(filter)).forEach(p=>{
    const tr = document.createElement("tr");
    const low = (p.threshold && p.stock <= p.threshold) || (DB.settings.lowThreshold && p.stock <= DB.settings.lowThreshold);
    if(low) tr.classList.add("low-stock");
    tr.innerHTML = `<td>${p.name}</td><td>${p.company}</td><td>${(p.stock||0).toFixed(2)}</td><td>৳${(p.price||0).toFixed(2)}</td><td>${p.threshold||DB.settings.lowThreshold}</td>
      <td>
        <button class="btn small" onclick="editProduct('${p.id}')">Edit</button>
        <button class="btn secondary small" onclick="promptAddStock('${p.id}')">Add Stock</button>
        <button class="btn small" onclick="deleteProduct('${p.id}')">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });

  // products dropdowns
  const fillProductSelect = (sel) => {
    if(!qs(sel)) return;
    qs(sel).innerHTML = "<option value=''>--Select--</option>";
    DB.products.forEach(p=> qs(sel).insertAdjacentHTML('beforeend', `<option value="${p.id}">${p.name} (${p.company}) - ${p.stock}kg</option>`));
  };
  fillProductSelect("#saleProduct"); fillProductSelect("#quickProduct");

  // customers table and selects
  const ctbody = qs("#customersTable tbody"); ctbody.innerHTML = "";
  DB.customers.forEach(c=>{
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${c.name}</td><td>${c.phone}</td><td>৳${(c.due||0).toFixed(2)}</td>
      <td>
        <button class="btn small" onclick="receivePayment('${c.id}')">Receive</button>
        <button class="btn secondary small" onclick="editCustomer('${c.id}')">Edit</button>
      </td>`;
    ctbody.appendChild(tr);
  });
  const fillCust = (sel) => {
    if(!qs(sel)) return;
    qs(sel).innerHTML = "<option value=''>Walk-in</option>";
    DB.customers.forEach(c=> qs(sel).insertAdjacentHTML('beforeend', `<option value="${c.id}">${c.name} (${c.phone})</option>`));
  };
  fillCust("#saleCustomer"); fillCust("#quickCustomer");

  // sales table
  const stbody = qs("#salesTable tbody"); stbody.innerHTML = "";
  DB.sales.slice().reverse().forEach(s=>{
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${s.date}</td><td>${s.productName}</td><td>${s.customerName||'Walk-in'}</td><td>${s.qty}</td><td>৳${s.total.toFixed(2)}</td><td>${s.paid}</td><td>৳${s.profit.toFixed(2)}</td>`;
    stbody.appendChild(tr);
  });

  // users list
  const ul = qs("#usersList"); ul.innerHTML = "<div class='small muted'>Existing users:</div>";
  DB.users.forEach(u=> ul.innerHTML += `<div class="small">${u.email} — <em>${u.role}</em></div>`);

  // low list
  const lowDiv = qs("#lowList");
  const lows = DB.products.filter(p => {
    const t = p.threshold || DB.settings.lowThreshold;
    return t && p.stock <= t;
  });
  lowDiv.innerHTML = lows.length ? lows.map(p=>`${p.name} (${p.stock}kg)`).join("<br>") : "<div class='small muted'>No low stock</div>";

  // auth UI
  if(currentUser){
    qs("#authArea").innerHTML = `<div class="small muted">Logged in as ${currentUser.email} (${currentUser.role})</div>`;
    qs("#currentUser").innerText = currentUser.email + " ("+currentUser.role+")";
    qs("#logoutBtn").classList.remove("hidden");
  }

}

/* Edit/delete utilities */
window.editProduct = function(id){
  const p = DB.products.find(x=>x.id===id);
  if(!p) return;
  const name = prompt("Name", p.name);
  if(name===null) return;
  p.name = name;
  p.company = prompt("Company", p.company) || p.company;
  p.cost = parseFloat(prompt("Cost", p.cost)||p.cost);
  p.price = parseFloat(prompt("Price", p.price)||p.price);
  p.stock = parseFloat(prompt("Stock", p.stock)||p.stock);
  p.threshold = parseFloat(prompt("Threshold", p.threshold||"")||p.threshold);
  saveDB();
};
window.promptAddStock = function(id){
  const p = DB.products.find(x=>x.id===id);
  const add = parseFloat(prompt("Add kg", 0)||0);
  if(add>0){ p.stock = +(p.stock + add); saveDB(); }
};
window.deleteProduct = function(id){
  if(!confirm("Delete this product?")) return;
  DB.products = DB.products.filter(p=>p.id!==id); saveDB();
};
window.editCustomer = function(id){
  const c = DB.customers.find(x=>x.id===id);
  const name = prompt("Name", c.name);
  if(name===null) return;
  c.name = name; c.phone = prompt("Phone", c.phone)||c.phone; saveDB();
};
window.receivePayment = function(id){
  const c = DB.customers.find(x=>x.id===id);
  const amt = parseFloat(prompt("Receive amount", 0)||0);
  if(amt>0){ c.due = Math.max(0, (c.due||0) - amt); saveDB(); alert("Received"); }
};

/* Delete user (owner only) - permission example */
function deleteUser(email){
  if(!currentUser || currentUser.role !== "owner"){ return alert("Only owner can delete users"); }
  if(!confirm("Delete user "+email+"?")) return;
  DB.users = DB.users.filter(u=>u.email!==email);
  saveDB();
}

/* Initialize UI */
renderAll();
showPage('dashboard');
attachAuthOpen();

/* Expose some for debugging */
window.DB = DB;
window.saveDB = saveDB;
window.sha256 = sha256;
