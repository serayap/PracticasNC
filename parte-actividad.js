/* Parte de actividad mensual - PracticasNC. Unico archivo, Firestore compat. */
(() => {
 'use strict';
 const $=(s,r)=>r.querySelector(s);
 const escapeHtml = v => {const div = document.createElement('div'); div.textContent = String(v ?? ''); return div.innerHTML;};
 const fechaValida=(s,y)=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!s.startsWith(`${y}-`))return false;const [a,m,d]=s.split('-').map(Number),x=new Date(a,m-1,d);return x.getFullYear()===a&&x.getMonth()===m-1&&x.getDate()===d;};
 const minutos=t=>{const m=/^(\d{2}):(\d{2})$/.exec(t||'');return m?Number(m[1])*60+Number(m[2]):null;};
 const horas=(a,b)=>{const x=minutos(a),y=minutos(b);return x===null||y===null?0:(y-x+1440)%1440;};
 const fmt=n=>Number((n/60).toFixed(2)).toLocaleString('es-ES',{maximumFractionDigits:2});
 const meses=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
 async function abrir(){
  if(typeof calendar==='undefined'||!calendar||typeof calendar.getDate!=='function'){alert('El calendario no está disponible.');return;}
  const fecha=calendar.getDate(),anio=fecha.getFullYear(),mes=fecha.getMonth()+1;
  const mesISO=`${anio}-${String(mes).padStart(2,'0')}`;
  const viejo=document.getElementById('pa-overlay');if(viejo)viejo.remove();
  const modal=document.createElement('div');modal.id='pa-overlay';modal.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#0009;overflow:auto;padding:14px;box-sizing:border-box';
  modal.innerHTML=`<div style="background:white;color:#222;font:14px Arial,sans-serif;max-width:900px;margin:auto;border-radius:10px;padding:18px"><h2>Parte de actividad mensual</h2><p>Mes del calendario: <strong>${meses[mes-1]} ${anio}</strong>. Los horarios se pueden corregir antes de imprimir.</p><div id="pa-aviso" role="status">Consultando festivos...</div><form id="pa-form"><div id="pa-datos" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px;margin:12px 0"></div><div style="max-height:48vh;overflow:auto"><table style="border-collapse:collapse;width:100%;text-align:center"><thead><tr><th rowspan="2">Día</th><th colspan="2">Mañana</th><th colspan="2">Tarde</th></tr><tr><th>Hora inicio</th><th>Hora finalización</th><th>Hora inicio</th><th>Hora finalización</th></tr></thead><tbody id="pa-filas"></tbody></table></div><p id="pa-error" role="alert" style="color:#b00020"></p><button type="submit" disabled>Imprimir / Guardar PDF</button> <button type="button" id="pa-cerrar">Cancelar</button></form></div>`;
  document.body.append(modal);
  const campos=[['empresa','Nombre empresa'],['direccionEmpresa','Dirección empresa'],['ccc','CCC'],['trabajador','Nombre trabajador'],['dni','DNI'],['direccionTrabajador','Dirección trabajador']];
  $('#pa-datos',modal).innerHTML=campos.map(([id,label])=>`<label style="display:grid;gap:4px">${label}<input type="text" id="pa-${id}" style="padding:7px;border:1px solid #aaa;border-radius:4px"></label>`).join('');
  const filas=$('#pa-filas',modal),ultimo=new Date(anio,mes,0).getDate();
  filas.innerHTML=Array.from({length:31},(_,i)=>`<tr><td>${i+1}</td>${['mi','mf','ti','tf'].map(k=>`<td><input type="time" data-dia="${i+1}" data-campo="${k}" aria-label="${k} día ${i+1}" style="width:100%;max-width:110px"></td>`).join('')}</tr>`).join('');
  $('#pa-cerrar',modal).addEventListener('click',()=>modal.remove());
  modal.addEventListener('click',e=>{if(e.target===modal)modal.remove();});
  try {
   if(typeof db==='undefined')throw Error('Firestore no está inicializado.');
   const doc=await db.collection('Festivos').doc(String(anio)).get();
   if(!doc.exists)throw Error(`No existe el documento Festivos/${anio}.`);
   const lista=doc.data().fechas;
   if(!Array.isArray(lista)||!lista.length||!lista.every(f=>fechaValida(f,anio)))throw Error(`El campo fechas de Festivos/${anio} debe ser un array de fechas AAAA-MM-DD.`);
   if(!modal.isConnected)return;
   const festivos=new Set(lista);
   for(let dia=1;dia<=31;dia++){
    const f=new Date(anio,mes-1,dia),clave=`${mesISO}-${String(dia).padStart(2,'0')}`;
    const laboral=dia<=ultimo&&f.getDay()!==0&&f.getDay()!==6&&!festivos.has(clave);
    const fila=filas.children[dia-1];fila.style.background=dia>ultimo?'#eee':laboral?'':'#fff1e7';
    for(const k of ['mi','mf','ti','tf']){
     const input=$(`[data-campo="${k}"]`, fila);input.disabled=dia>ultimo;
     input.value=laboral?(k==='mi'?'10:00':k==='mf'?'12:00':''):'';
    }
   }
   $('#pa-aviso',modal).textContent='Días laborables: 10:00 a 12:00 (HT = 2). Sábados, domingos y festivos sin horario.';
   $('button[type="submit"]',modal).disabled=false;
  }catch(error){$('#pa-aviso',modal).textContent=`No se puede generar el parte: ${error.message}`;return;}
  $('#pa-form',modal).addEventListener('submit',e=>{
   e.preventDefault();
   const valor=id=>$('#pa-'+id,modal).value.trim();
   const datos=Array.from({length:31},(_,i)=>Object.fromEntries(['mi','mf','ti','tf'].map(k=>[k,$(filas,`[data-dia="${i+1}"][data-campo="${k}"]`).value])));
   for(let i=0;i<ultimo;i++){const d=datos[i];if((!!d.mi!==!!d.mf)||(!!d.ti!==!!d.tf)){$('#pa-error',modal).textContent=`Completa las dos horas del día ${i+1}.`;return;}}
   const ventana=window.open('','_blank');if(!ventana){$('#pa-error',modal).textContent='Permite las ventanas emergentes para imprimir.';return;}
   let totalM=0,totalT=0;
   const filasPdf=datos.map((d,i)=>{const a=i<ultimo?horas(d.mi,d.mf):0,b=i<ultimo?horas(d.ti,d.tf):0;totalM+=a;totalT+=b;return `<tr><td class="dia">${i+1}</td><td>${escapeHtml(d.mi)}</td><td></td><td>${escapeHtml(d.mf)}</td><td></td><td>${a?fmt(a):''}</td><td>${escapeHtml(d.ti)}</td><td></td><td>${escapeHtml(d.tf)}</td><td></td><td>${b?fmt(b):''}</td></tr>`;}).join('');
   const seccion=(titulo,campos)=>`<section><div class="banda">${titulo}</div>${campos.map(([label,v])=>`<div class="dato"><b>${label}</b><span>${escapeHtml(v)}</span></div>`).join('')}</section>`;
   ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Parte actividad ${mesISO}</title><style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font:9px Arial,sans-serif;color:#111;margin:0}.ident{display:grid;grid-template-columns:1.25fr 1fr;border:1px solid #222;min-height:35mm}.ident section+section{border-left:2px solid #222}.banda{background:#292929;color:white;text-align:center;padding:4px}.dato{display:flex;gap:7px;padding:5px 6px;border-bottom:1px solid #ddd}.dato b{width:65px}.dato span{flex:1}.mes{text-align:right;font-size:12px;font-weight:bold;margin:4px 0}table{border-collapse:collapse;width:100%;table-layout:fixed}th{background:#303030;color:white;font-weight:normal;font-size:8px;padding:4px 1px;border:1px solid #333}td{height:5.55mm;border:1px solid #333;text-align:center;font-size:8px}.dia{background:#303030;color:white;width:7%}.firmas{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10mm 8mm 0}.firma{border:1px solid #222;height:31mm;padding:5px;font-weight:bold}.acciones{padding:10px;background:#eee;text-align:center}@media print{.acciones{display:none}}</style></head><body><div class="acciones"><button onclick="window.print()">Imprimir / Guardar PDF</button></div><div class="ident">${seccion('Datos identificativos Empresa',[['NOMBRE',valor('empresa')],['DIRECCIÓN',valor('direccionEmpresa')],['CCC',valor('ccc')]])}${seccion('Datos identificativos trabajador',[['NOMBRE',valor('trabajador')],['DNI',valor('dni')],['DIRECCIÓN',valor('direccionTrabajador')]])}</div><div class="mes">${meses[mes-1]} ${anio}</div><table><colgroup><col style="width:7%">${Array(10).fill('<col style="width:9.3%">').join('')}</colgroup><thead><tr><th rowspan="2">CD</th><th colspan="5">MAÑANA</th><th colspan="5">TARDE</th></tr><tr>${Array(2).fill('<th>Hora inicio</th><th>Firma</th><th>Hora finalización</th><th>Firma</th><th>HT</th>').join('')}</tr></thead><tbody>${filasPdf}<tr><td colspan="5">Total horas mañana</td><td>${fmt(totalM)}</td><td colspan="4">Total horas tarde</td><td>${fmt(totalT)}</td></tr></tbody></table><div class="firmas"><div class="firma">Fdo. Empresa</div><div class="firma">Fdo. Trabajador</div></div></body></html>`);
   ventana.document.close();
  });
 }
 function instalar(){if(document.getElementById('pa-boton'))return true;const original=document.getElementById('descargar-pdf')||[...document.querySelectorAll('button')].find(b=>b.textContent.trim().toLowerCase()==='parte semanal');if(!original)return false;const btn=document.createElement('button');btn.id='pa-boton';btn.type='button';btn.textContent='Parte actividad';btn.className=original.className;btn.style.marginLeft='8px';btn.addEventListener('click',abrir);original.insertAdjacentElement('afterend',btn);return true;}
 if(!instalar()){const obs=new MutationObserver(()=>{if(instalar())obs.disconnect();});obs.observe(document.body,{childList:true,subtree:true});setTimeout(()=>obs.disconnect(),20000);}
})();
