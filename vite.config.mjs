const STAMP = new Date().toISOString().slice(5,16).replace(/[-:T]/g,'') + '-' + Math.random().toString(36).slice(2,6);
export default { base:'./', define:{ __BUILD__: JSON.stringify(STAMP) }, build:{target:'es2020', rollupOptions:{ input:{ main:'index.html', preview:'preview.html' } }} }
