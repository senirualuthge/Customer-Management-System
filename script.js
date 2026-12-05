(function(){
 var KEY="icet-customers-v1", list=[], editId=null, pendingDelete=null;
 var COLORS={"Enquiry":"var(--s-enquiry)","Follow-up":"var(--s-follow)","Enrolled":"var(--s-enrolled)","Lost":"var(--s-lost)"};
 var $=function(id){return document.getElementById(id)};

 function load(){
  try{var raw=localStorage.getItem(KEY); if(raw){list=JSON.parse(raw)||[];return}}catch(e){}
  var d=new Date().toISOString().slice(0,10);
  list=[
   {id:1,name:"Nimal Perera",phone:"0771234567",email:"nimal@example.com",course:"Java Programming",status:"Enquiry",notes:"Asked about evening batches.",date:d},
   {id:2,name:"Kavindi Silva",phone:"0712345678",email:"kavindi@example.com",course:"SQL & DBMS",status:"Follow-up",notes:"Call back on Friday.",date:d},
   {id:3,name:"Tharindu Fernando",phone:"0759876543",email:"tharindu@example.com",course:"Web Development",status:"Enrolled",notes:"Paid first instalment.",date:d}
  ];
 }
 function save(){try{localStorage.setItem(KEY,JSON.stringify(list))}catch(e){}}
 function esc(s){var d=document.createElement("div");d.textContent=s==null?"":String(s);return d.innerHTML}

 function renderStats(){
  var counts={"Enquiry":0,"Follow-up":0,"Enrolled":0,"Lost":0};
  list.forEach(function(c){counts[c.status]=(counts[c.status]||0)+1});
  var h='<div class="stat" style="--c:var(--brand)"><b>'+list.length+'</b><span>Total customers</span></div>';
  Object.keys(counts).forEach(function(k){h+='<div class="stat" style="--c:'+COLORS[k]+'"><b>'+counts[k]+'</b><span>'+k+'</span></div>'});
  $("stats").innerHTML=h;
 }

 function render(){
  var q=$("q").value.trim().toLowerCase(), f=$("filter").value;
  var shown=list.filter(function(c){
   if(f&&c.status!==f)return false;
   if(!q)return true;
   return [c.name,c.phone,c.email,c.course].join(" ").toLowerCase().indexOf(q)>-1;
  }).sort(function(a,b){return b.id-a.id});
  $("rows").innerHTML=shown.map(function(c){
   var act=pendingDelete===c.id
    ?'<span>Delete this customer?</span><button class="btn sm danger" data-a="yes" data-id="'+c.id+'">Yes, delete</button><button class="btn sm" data-a="no">Keep</button>'
    :'<button class="btn sm" data-a="edit" data-id="'+c.id+'">Edit</button><button class="btn sm danger" data-a="del" data-id="'+c.id+'">Delete</button>';
   return '<tr><td><b>'+esc(c.name)+'</b><small>'+esc(c.phone)+(c.email?' &middot; '+esc(c.email):'')+'</small>'+(c.notes?'<small>'+esc(c.notes)+'</small>':'')+'</td>'
    +'<td>'+esc(c.course)+'</td><td><span class="tag" style="--c:'+COLORS[c.status]+'">'+esc(c.status)+'</span></td>'
    +'<td>'+esc(c.date)+'</td><td><div class="rowact">'+act+'</div></td></tr>';
  }).join("");
  $("empty").hidden=shown.length>0;
  renderStats();
 }

 function openForm(c){
  editId=c?c.id:null;
  $("formTitle").textContent=c?"Edit customer":"Add customer";
  $("f-name").value=c?c.name:""; $("f-phone").value=c?c.phone:""; $("f-email").value=c?c.email:"";
  $("f-course").value=c?c.course:"Java Programming"; $("f-status").value=c?c.status:"Enquiry"; $("f-notes").value=c?c.notes:"";
  $("err").textContent=""; $("form").hidden=false; $("f-name").focus();
 }
 function closeForm(){$("form").hidden=true;editId=null}

 $("add").onclick=function(){openForm(null)};
 $("cancel").onclick=closeForm;
 $("save").onclick=function(){
  var name=$("f-name").value.trim(), phone=$("f-phone").value.trim(), email=$("f-email").value.trim();
  if(!name){$("err").textContent="Enter the customer’s name.";return}
  if(!/^[0-9+\s-]{7,15}$/.test(phone)){$("err").textContent="Enter a valid phone number, for example 0771234567.";return}
  if(email&&!/^\S+@\S+\.\S+$/.test(email)){$("err").textContent="Enter a valid email address or leave it empty.";return}
  var data={name:name,phone:phone,email:email,course:$("f-course").value,status:$("f-status").value,notes:$("f-notes").value.trim()};
  if(editId!==null){list=list.map(function(c){return c.id===editId?Object.assign({},c,data):c})}
  else{data.id=Date.now();data.date=new Date().toISOString().slice(0,10);list.push(data)}
  save();closeForm();render();
 };
 $("rows").onclick=function(e){
  var b=e.target.closest("button");if(!b)return;
  var id=Number(b.getAttribute("data-id")),a=b.getAttribute("data-a");
  if(a==="edit"){openForm(list.filter(function(c){return c.id===id})[0])}
  else if(a==="del"){pendingDelete=id;render()}
  else if(a==="no"){pendingDelete=null;render()}
  else if(a==="yes"){list=list.filter(function(c){return c.id!==id});pendingDelete=null;save();render()}
 };
 $("q").oninput=render; $("filter").onchange=render;
 $("theme").onclick=function(){
  var r=document.documentElement,dark=r.getAttribute("data-theme")==="dark"||(r.getAttribute("data-theme")!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
  r.setAttribute("data-theme",dark?"light":"dark");
 };
 load();render();
})();
