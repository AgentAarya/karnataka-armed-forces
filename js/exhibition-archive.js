(() => {
"use strict";
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const dossier = $("#dossier");
const openDialog = dialog => dialog.showModal();
$("#close-dossier")?.addEventListener("click", () => dossier.close());
dossier?.addEventListener("click", event => { if (event.target === dossier) dossier.close(); });
const bios={cariappa:["PUBLIC RECORD / 001","Field Marshal K. M. Cariappa","15 January 1949","Cariappa took command of the Indian Army from its last British Commander-in-Chief. His appointment became the basis for Army Day, observed on 15 January each year. His connection to Kodagu is celebrated as part of Karnataka's military heritage.","https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1790154&lang=2&reg=48"],thimayya:["PUBLIC RECORD / 002","General K. S. Thimayya","A legacy of leadership","General Thimayya served as Chief of the Army Staff. In 2017 the Army Chief unveiled statues honouring him and Cariappa at Gonikoppal in Kodagu. The museum in Madikeri preserves his legacy.","https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1508246&lang=2&reg=48"]};
function node(tag,txt,cls){const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e}
$$("[data-dossier]").forEach(b=>b.addEventListener("click",()=>{const d=bios[b.dataset.dossier],c=$("#dossier-content"),a=node("a","Read official public record ↗");a.href=d[4];a.target="_blank";a.rel="noopener";c.replaceChildren(node("p",d[0],"mono"),node("h2",d[1]),node("h3",d[2]),node("p",d[3]),a);openDialog(dossier)}));

const views={"air":["5/5f","TEJAS_MK1A_preparing_for_first_flight.jpg","Tejas Mk1A preparing for its first flight","Ground preparation: aircraft production and flight testing depend on engineers, technicians and quality checks.","Government of India · GODL-India"],"jet":["","HAL_Tejas_taking_off_at_Aero_India_2011.jpg","Tejas taking off at Aero India 2011","Aero India displays connect aviation technology with public education.","See Wikimedia Commons file for author and licence"],"flight":["a/ae","Tejas_MK1A_flying_at_Aero_India_2025.jpg","Tejas Mk1A at Aero India 2025","Aero India gives the public a window into aviation development and engineering careers.","Government of India · GODL-India"],"formation":["","HAL_TEJAS_MK-1_and_B-1_Lancer.jpg","Tejas aircraft in formation at Aero India 2021","Formation flying illustrates coordination and professional teamwork.","Government of India · GODL-India"]};$$("[data-view]").forEach(b=>b.addEventListener("click",()=>{const v=views[b.dataset.view],img=$("#aircraft-photo"),credit=$("#aircraft-credit");if(!v||!img||!credit)return;$$("[data-view]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));img.style.visibility="visible";img.src=v[0]?"https://upload.wikimedia.org/wikipedia/commons/"+v[0]+"/"+v[1]:"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(v[1])+"?width=1280";img.alt=v[2];credit.href="https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(v[1]);credit.textContent=v[4]+" ↗";$("#part-note").textContent=v[3]}));
const places={Belagavi:["TRAINING / LAND & SKY","Belagavi is associated with Army and Air Force training institutions, including the Maratha Light Infantry Regimental Centre and Airmen Training School.","https://www.indianarmy.nic.in/"],Karwar:["MARITIME / ARABIAN SEA","Project Seabird supports India's Navy through major infrastructure on Karnataka's coast.","https://www.pib.gov.in/PressReleasePage.aspx?PRID=2100103&lang=2&reg=48"],Kodagu:["HERITAGE / LEADERSHIP","The region is associated with Field Marshal Cariappa and General Thimayya, both commemorated at Gonikoppal.","https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1508246&lang=2&reg=48"],Bengaluru:["INNOVATION / AEROSPACE","HAL, BEL and DRDO are important contributors to Bengaluru's defence engineering ecosystem.","https://hal-india.co.in/our-history"]};
$$("[data-place]").forEach(b=>b.addEventListener("click",()=>{const p=b.dataset.place,d=places[p];$$("[data-place]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.place===p)));const a=node("a","Official source ↗");a.href=d[2];a.target="_blank";a.rel="noopener";$("#atlas-info").replaceChildren(node("p",d[0],"mono"),node("h3",p),node("p",d[1]),a)}));

function revealArchiveRecord() {
 const id = location.hash.slice(1);
 const target = document.getElementById(id);
 const record = target?.closest(".archive-record");
 if (!record) return;
 record.open = true;
 if (target !== record) requestAnimationFrame(() => target.scrollIntoView());
}
window.addEventListener("hashchange", revealArchiveRecord);
revealArchiveRecord();
})();
