(function(){
  "use strict";
  var URL="https://rfjcgbehvyybthprbvqm.supabase.co",KEY="sb_publishable_E7O9tR2EkZP6-RQFrWUySA_m-V1RCnB",BUCKET="classified-images";
  var client=window.supabase&&window.supabase.createClient(URL,KEY),form=document.getElementById("listingForm"),files=document.getElementById("images"),preview=document.getElementById("imagePreview"),notice=document.getElementById("formStatus"),submit=document.getElementById("submitButton"),recent=document.getElementById("recentListings");
  var labels={product:"Product",car:"Car",land:"Land & property",other:"Other"};
  var year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();
  function message(text,kind){notice.textContent=text;notice.className="notice"+(kind?" "+kind:"");}
  function money(value){return "PKR "+new Intl.NumberFormat("en-PK").format(Number(value)||0);}
  function timeAgo(value){
    if(!value)return "";
    var date=new Date(value);
    if(isNaN(date.getTime()))return "";
    var secs=Math.floor((Date.now()-date.getTime())/1000);
    if(secs<60)return "just now";
    var units=[["year",31536000],["month",2592000],["week",604800],["day",86400],["hour",3600],["minute",60]];
    for(var i=0;i<units.length;i++){
      var count=Math.floor(secs/units[i][1]);
      if(count>=1)return count+" "+units[i][0]+(count===1?"":"s")+" ago";
    }
    return "just now";
  }
  function exactDate(value){
    if(!value)return "";
    var date=new Date(value);
    if(isNaN(date.getTime()))return "";
    return date.toLocaleString("en-PK",{dateStyle:"medium",timeStyle:"short"});
  }
  async function loadRecent(){
    if(!recent||!client)return;
    var result=await client.from("classified_listings").select("id,title,category,price,city,created_at").eq("active",true).order("created_at",{ascending:false}).limit(20);
    recent.replaceChildren();
    if(result.error){var err=document.createElement("p");err.className="recent-meta";err.textContent="Could not load recent listings.";recent.appendChild(err);return;}
    var rows=result.data||[];
    if(!rows.length){var empty=document.createElement("p");empty.className="recent-meta";empty.textContent="No listings posted yet.";recent.appendChild(empty);return;}
    rows.forEach(function(item){
      var row=document.createElement("div");row.className="recent-item";
      var info=document.createElement("div");info.className="recent-info";
      var title=document.createElement("p");title.className="recent-title";title.textContent=item.title;
      var meta=document.createElement("p");meta.className="recent-meta";meta.textContent=(labels[item.category]||"Listing")+" · "+item.city+" · "+money(item.price);
      info.append(title,meta);
      var time=document.createElement("span");time.className="recent-time";time.textContent=timeAgo(item.created_at);time.title="Posted "+exactDate(item.created_at);
      row.append(info,time);
      recent.appendChild(row);
    });
  }
  function validate(fileList){if(!fileList.length||fileList.length>5)return "Choose between 1 and 5 photos.";for(var i=0;i<fileList.length;i++){var f=fileList[i];if(!["image/jpeg","image/png","image/webp"].includes(f.type))return "Photos must be JPG, PNG or WebP.";if(f.size>5*1024*1024)return "Each photo must be smaller than 5 MB.";}return "";}
  files.addEventListener("change",function(){preview.replaceChildren();var error=validate(files.files);if(error){message(error,"error");return;}Array.from(files.files).forEach(function(file){var img=document.createElement("img");img.alt="Selected listing photo";img.src=window.URL.createObjectURL(file);preview.appendChild(img);});message(" ","");});
  form.addEventListener("submit",async function(event){event.preventDefault();message("","");if(!client){message("The listing service is unavailable. Please try again later.","error");return;}if(form.website.value)return;var problem=validate(files.files);if(problem){message(problem,"error");return;}submit.disabled=true;submit.textContent="Uploading photos…";
    var uploaded=[];
    try{
      for(var i=0;i<files.files.length;i++){var file=files.files[i],ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg",path=Date.now()+"-"+crypto.randomUUID()+"."+ext;var up=await client.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;uploaded.push(client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);}
      submit.textContent="Publishing ad…";var data=new FormData(form);var phone=String(data.get("phone")).replace(/[^0-9+]/g,"");var result=await client.from("classified_listings").insert({title:String(data.get("title")).trim(),category:String(data.get("category")),description:String(data.get("description")).trim(),price:Number(data.get("price")),city:String(data.get("city")).trim(),phone:phone,image_urls:uploaded,active:true}).select("id,created_at").single();if(result.error)throw result.error;
      form.reset();preview.replaceChildren();var posted=timeAgo(result.data&&result.data.created_at)||"just now";message("Your ad is live (posted "+posted+")! Visit Innovax Classified to see it.","success");submit.textContent="Ad published";loadRecent();setTimeout(function(){submit.disabled=false;submit.textContent="Publish ad";},2500);
    }catch(error){console.error("Classified submission error",error);message("Could not publish your ad. Please try again. If this continues, contact Innovax.","error");submit.disabled=false;submit.textContent="Publish ad";}
  });
  loadRecent();
})();
