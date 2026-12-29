const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
try{
for(const [w,h] of [[320,700],[360,800],[390,844],[430,932],[768,1024],[900,900],[1440,900]]){
const p=await b.newPage({viewport:{width:w,height:h},isMobile:w<=768,hasTouch:w<=768,reducedMotion:'reduce'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
await p.goto('http://127.0.0.1:8765',{waitUntil:'networkidle'});
const check=async(label)=>{
const layout=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth,hero:document.querySelector('.hero-grid').getBoundingClientRect().width,phone:document.querySelector('.phone').getBoundingClientRect().width,panel:document.querySelector('.demo-panels').getBoundingClientRect().width,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)}));
assert(layout.scroll<=layout.width+1,JSON.stringify({label,w,layout}));assert(layout.phone<=layout.panel+1,JSON.stringify(layout));assert.equal(layout.broken.length,0,JSON.stringify(layout));return layout;
};
const layout=await check('initial');
await p.screenshot({path:'qa-hero-'+w+'.png'});
if(w<=1080){await p.locator('#menu').click();assert(await p.locator('#navlinks').isVisible());await p.locator('#navlinks a[href="#demo"]').click();assert.equal(await p.locator('#menu').getAttribute('aria-expanded'),'false');}
await p.locator('#demo').scrollIntoViewIfNeeded();
if(w<=800){const r=await p.locator('#next').boundingBox();assert(r.width>=44&&r.height>=44,JSON.stringify(r));}
await p.locator('#next').click();await p.locator('#next').click();
await p.getByRole('button',{name:'Autorizar análisis de ejemplo'}).click();assert.match(await p.locator('#messages').innerText(),/concedida/);
await p.locator('#next').click();await check('products');
await p.locator('[data-action=details][data-id="0"]').click();assert(await p.locator('#productDialog').isVisible());await p.locator('#closeDialog').click();
await p.locator('#messages [data-action=add][data-id="0"]').click();
await p.locator('#messages [data-action=add][data-id="4"]').click();
assert.equal(await p.locator('#total').innerText(),'S/189.80');assert.equal(await p.locator('#remaining').innerText(),'S/10.20');
await check('cart');await p.screenshot({path:'qa-cart-'+w+'.png'});
await p.locator('[data-action=minus]').last().click();assert.equal(await p.locator('#total').innerText(),'S/89.90');
await p.locator('[data-action=finish]').click();assert.match(await p.locator('#messages').innerText(),/No se realizó ningún pedido/);
await p.locator('#industry2').click();assert.match(await p.locator('#industryPanel').innerText(),/ferretería/i);
await p.locator('#agentName').fill('Tienda Test');assert.equal(await p.locator('#previewName').innerText(),'Tienda Test');await p.locator('#agentCatalog').selectOption('Mobiliario');assert.equal(await p.locator('#previewCatalog').innerText(),'Catálogo: Mobiliario');
await p.locator('#contacto').scrollIntoViewIfNeeded();await check('contact');assert.equal(errors.length,0,errors.join('\n'));
console.log(w+'x'+h+' PASS: '+JSON.stringify(layout)+' navigation, touch targets, demo, modal, cart, industry, white-label; no JS/HTTP errors');await p.close()
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
