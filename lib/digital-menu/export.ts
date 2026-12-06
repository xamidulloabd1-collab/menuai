import type { DigitalMenuConfig, DigitalMenuData, DigitalMenuLabels } from "./types";

const isEmbeddedImage = (value: string | undefined) =>
  typeof value === "string" && /^data:image\//i.test(value);

function descriptionForLanguage(
  dish: DigitalMenuData["dishes"][number],
  language: DigitalMenuConfig["language"],
) {
  const localized = {
    uz: dish.descUz,
    ru: dish.descRu,
    en: dish.descEn,
  }[language];
  return localized || dish.description || "";
}

export function createStandaloneMenuHtml(
  data: DigitalMenuData,
  config: DigitalMenuConfig,
  labels: DigitalMenuLabels,
): string {
  const exportData = {
    restaurant: {
      name: data.restaurant.name,
      phone: data.restaurant.phone ?? "",
      address: data.restaurant.address ?? "",
      hours: data.restaurant.hours ?? "",
      logoDataUrl: isEmbeddedImage(data.restaurant.logoDataUrl)
        ? data.restaurant.logoDataUrl
        : "",
    },
    categories: data.categories
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(({ id, name }) => ({ id, name })),
    dishes: data.dishes.map((dish) => ({
      id: dish.id,
      categoryId: dish.categoryId,
      name: dish.name,
      description: descriptionForLanguage(dish, config.language),
      price: dish.price,
      currency: dish.currency,
      imageDataUrl: isEmbeddedImage(dish.imageDataUrl) ? dish.imageDataUrl : "",
    })),
    config,
    labels,
  };
  const serializedData = JSON.stringify(exportData)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  return `<!DOCTYPE html>
<html lang="${config.language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>Digital Menu</title>
  <style>
    :root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#17211c;background:#f3f6f4;font-synthesis:none;text-rendering:optimizeLegibility}
    *{box-sizing:border-box}
    body{margin:0;min-height:100vh;padding:24px 12px}
    #menu{max-width:440px;margin:0 auto;border-radius:28px;overflow:hidden;background:#fff;box-shadow:0 24px 70px #10201620;min-height:calc(100vh - 48px)}
    [data-theme="modern"]{--accent:#047857;--accent-soft:#ecfdf5;--ink:#17211c;--muted:#66736b;--surface:#fff;--line:#e4ebe6;--cover:#064e3b}
    [data-theme="minimal"]{--accent:#374151;--accent-soft:#f3f4f6;--ink:#18181b;--muted:#71717a;--surface:#fff;--line:#e4e4e7;--cover:#f4f4f5}
    [data-theme="luxury"]{--accent:#c6a15b;--accent-soft:#29251d;--ink:#f7f4ed;--muted:#c9c1b2;--surface:#171614;--line:#39352e;--cover:#0b0b0a}
    [data-theme="luxury"] #menu{background:var(--surface);color:var(--ink)}
    .cover{position:relative;min-height:190px;padding:26px 22px 24px;display:flex;align-items:flex-end;gap:14px;background:var(--cover);color:#fff}
    [data-theme="minimal"] .cover{color:#27272a}
    .logo{width:64px;height:64px;flex:none;border-radius:18px;object-fit:cover;background:#ffffff20}
    .brand-name{margin:0;font-size:25px;line-height:1.15;letter-spacing:-.04em}
    .contact{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:12px;color:inherit;font-size:12px;opacity:.82}
    .search-wrap{padding:16px 16px 10px;background:var(--surface)}
    .search{width:100%;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--surface);color:var(--ink);font:inherit;outline:none}
    .search:focus{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 18%,transparent)}
    .categories{position:sticky;top:0;z-index:3;display:flex;gap:8px;overflow-x:auto;padding:8px 16px 14px;background:var(--surface);border-bottom:1px solid var(--line);scrollbar-width:none}
    .categories::-webkit-scrollbar{display:none}
    .category-link{flex:none;border:0;border-radius:999px;padding:9px 13px;background:var(--accent-soft);color:var(--accent);font:600 13px inherit;cursor:pointer;white-space:nowrap}
    .category-link:hover,.category-link:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .groups{padding:6px 16px 22px}
    .group{scroll-margin-top:65px}
    .group-title{margin:22px 0 12px;font-size:18px;letter-spacing:-.02em;color:var(--ink)}
    .dish-card{display:flex;gap:13px;padding:14px 0;border-bottom:1px solid var(--line)}
    .dish-image{width:82px;height:82px;flex:none;border-radius:16px;object-fit:cover;background:var(--accent-soft)}
    .dish-info{min-width:0;flex:1}
    .dish-name{margin:2px 0 5px;font-size:15px;font-weight:650;color:var(--ink)}
    .dish-description{margin:0;color:var(--muted);font-size:13px;line-height:1.5;overflow-wrap:anywhere}
    .dish-price{display:block;margin-top:9px;color:var(--accent);font-size:14px;font-weight:700}
    .empty{padding:38px 16px;text-align:center;color:var(--muted);font-size:14px}
    @media(max-width:480px){body{padding:0}#menu{min-height:100vh;border-radius:0;box-shadow:none}}
  </style>
</head>
<body data-theme="${config.theme}">
  <div id="menu">
    <header id="restaurant-header" class="cover"></header>
    <div class="search-wrap"><input id="menu-search" class="search" type="search" autocomplete="off"></div>
    <nav id="category-nav" class="categories" aria-label="Menu categories"></nav>
    <main id="menu-groups" class="groups"></main>
  </div>
  <script id="menu-data" type="application/json">${serializedData}</script>
  <script>
    (function(){
      "use strict";
      const data=JSON.parse(document.getElementById("menu-data").textContent);
      const header=document.getElementById("restaurant-header");
      const nav=document.getElementById("category-nav");
      const groupsRoot=document.getElementById("menu-groups");
      const search=document.getElementById("menu-search");
      search.placeholder=data.labels.searchPlaceholder;
      search.setAttribute("aria-label",data.labels.searchPlaceholder);
      function element(tag,className,text){
        const node=document.createElement(tag);
        if(className)node.className=className;
        if(text!==undefined)node.textContent=text;
        return node;
      }
      if(data.restaurant.logoDataUrl){
        const logo=element("img","logo");
        logo.src=data.restaurant.logoDataUrl;
        logo.alt=data.restaurant.name;
        header.appendChild(logo);
      }
      const brand=element("div","");
      brand.appendChild(element("h1","brand-name",data.restaurant.name));
      const contact=element("div","contact");
      [[data.labels.phone,data.restaurant.phone],[data.labels.address,data.restaurant.address],[data.labels.hours,data.restaurant.hours]]
        .filter((entry)=>entry[1])
        .forEach((entry)=>contact.appendChild(element("span","",entry[0]+": "+entry[1])));
      if(contact.childNodes.length)brand.appendChild(contact);
      header.appendChild(brand);
      function render(){
        const query=search.value.trim().toLocaleLowerCase(data.config.language);
        const matches=(dish)=>dish.name.toLocaleLowerCase(data.config.language).includes(query);
        const knownCategoryIds=new Set(data.categories.map((category)=>category.id));
        const buckets=data.categories.map((category)=>({
          id:category.id,name:category.name,dishes:data.dishes.filter((dish)=>dish.categoryId===category.id&&matches(dish))
        })).filter((category)=>category.dishes.length);
        const otherDishes=data.dishes.filter((dish)=>!knownCategoryIds.has(dish.categoryId)&&matches(dish));
        if(otherDishes.length)buckets.push({id:"uncategorized",name:data.labels.uncategorized,dishes:otherDishes});
        nav.replaceChildren();
        groupsRoot.replaceChildren();
        buckets.forEach((bucket,index)=>{
          const sectionId="menu-category-"+index;
          const navButton=element("button","category-link",bucket.name);
          navButton.type="button";
          navButton.addEventListener("click",()=>document.getElementById(sectionId).scrollIntoView({behavior:"smooth",block:"start"}));
          nav.appendChild(navButton);
          const section=element("section","group");
          section.id=sectionId;
          section.appendChild(element("h2","group-title",bucket.name));
          bucket.dishes.forEach((dish)=>{
            const card=element("article","dish-card");
            if(data.config.showImages&&/^data:image\\//i.test(dish.imageDataUrl||"")){
              const image=element("img","dish-image");
              image.src=dish.imageDataUrl;
              image.alt=dish.name;
              card.appendChild(image);
            }
            const info=element("div","dish-info");
            info.appendChild(element("h3","dish-name",dish.name));
            if(data.config.showDescriptions&&dish.description)info.appendChild(element("p","dish-description",dish.description));
            if(data.config.showPrices)info.appendChild(element("span","dish-price",Number(dish.price).toLocaleString(data.config.language)+" "+dish.currency));
            card.appendChild(info);
            section.appendChild(card);
          });
          groupsRoot.appendChild(section);
        });
        if(!buckets.length)groupsRoot.appendChild(element("p","empty",data.labels.noResults));
      }
      search.addEventListener("input",render);
      render();
    })();
  </script>
</body>
</html>`;
}
