/* Parte de actividad mensual. Integracion no invasiva en administracion.html. */
(() => {
  'use strict';
  const normalizar = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const buscarBoton = () => [...document.querySelectorAll('button,a,input[type="button"]')].find(e => normalizar(e.textContent || e.value).includes('parte semanal'));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const min = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1]*60 + +m[2] : null; };
  const dur = (a,b) => { const x=min(a),y=min(b); return x===null||y===null ? 0 : (y-x+1440)%1440; };
  const fmt = n => (n/60).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
  // El calendario FullCalendar y Firestore compat ya existen en administracion.html.
  function mesVisualizado() {
    if (typeof calendar === 'undefined' || !calendar || typeof calendar.getDate !== 'function') {
      throw new Error('El calendario todavía no está disponible.');
    }
    const d=calendar.getDate();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  }
  async function leerFestivos(ano) {
    if (typeof db === 'undefined') throw new Error('No se ha inicializado Firestore.');
    const doc=await db.collection('Festivos').doc(String(ano)).get();
    if (!doc.exists) throw new Error(`No existe Festivos/${ano} en Firestore. No se puede generar el parte sin verificar los festivos.`);
    const fechas=doc.data().fechas;
    if (!Array.isArray(fechas) || !fechas.length || fechas.some(f=>typeof f!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(f)||!f.startsWith(`${ano}-`))) {
      throw new Error(`Festivos/${ano} no tiene un array de fechas válido y completo.`);
    }
    return new Set(fechas);
  }
  async function abrir() {
    let mesActual;
    try { mesActual=mesVisualizado(); } catch(e) { alert(e.message); return; }
    const overlay=document.createElement('div'); overlay.id='pa-overlay';
    overlay.style.cssText='position:fixed;inset:0;background:#0009;z-index:2147483647;overflow:auto;padding:18px;box-sizing:border-box';
    overlay.innerHTML=`<div style="max-width:900px;margin:auto;background:white;color:#222;border-radius:10px;padding:20px;font:14px Arial,sans-serif"><h2>Parte de actividad mensual</h2><p>Introduce o revisa los datos antes de generar el PDF. Las horas se introducen manualmente en esta primera versión.</p><form id="pa-form"><div id="pa-datos" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px"></div><p id="pa-aviso" role="status" style="font-weight:bold;color:#875200"></p><p><b>Horarios por día</b> (mañana y tarde). Deja en blanco los días sin actividad.</p><div style="max-height:45vh;overflow:auto"><table style="width:100%;border-collapse:collapse;text-align:center"><thead><tr><th>Día</th><th>Inicio mañana</th><th>Fin mañana</th><th>Inicio tarde</th><th>Fin tarde</th></tr></thead><tbody id="pa-filas"></tbody></table></div><p id="pa-error" style="color:#a00" role="alert"></p><button type="submit">Imprimir / Guardar PDF</button> <button type="button" id="pa-cerrar">Cancelar</button></form></div>`;
    document.body.append(overlay);
    const fields=[['empresa','Nombre empresa'],['direccionEmpresa','Dirección empresa'],['ccc','CCC'],['trabajador','Nombre trabajador'],['dni','DNI'],['direccionTrabajador','Dirección trabajador'],['mes','Mes del parte']];
    overlay.querySelector('#pa-datos').innerHTML=fields.map(([id,label])=>`<label style="display:grid;gap:4px">${label}<input id="pa-${id}" ${id==='mes'?'type="month"':'type="text"'} style="padding:7px;border:1px solid #aaa;border-radius:4px" value="${id==='mes'?mesActual:''}"></label>`).join('');
    const tbody=overlay.querySelector('#pa-filas');
    tbody.innerHTML=Array.from({length:31},(_,i)=>`<tr><td>${i+1}</td>${['mi','mf','ti','tf'].map(k=>`<td><input aria-label="${k} día ${i+1}" data-dia="${i+1}" data-campo="${k}" type="time" style="max-width:110px;width:100%"></td>`).join('')}</tr>`).join('');
    async function establecerHorarioPredeterminado() {
      const [year,month] = overlay.querySelector('#pa-mes').value.split('-').map(Number);
      const dias = year && month ? new Date(year,month,0).getDate() : 0;
      const aviso = overlay.querySelector('#pa-aviso');
      aviso.textContent='Consultando festivos de Dos Hermanas en Firestore...';
      let fechas;
      try { fechas=await leerFestivos(year); }
      catch(e) { aviso.textContent=e.message; overlay.querySelector('button[type="submit"]').disabled=true; return; }
      overlay.querySelector('button[type="submit"]').disabled=false;
      aviso.textContent='Festivos consultados en Firestore. Se excluyen fines de semana y festivos.';
      for (let day=1;day<=31;day++) {
        for (const campo of ['mi','mf','ti','tf']) {
          const input=tbody.querySelector(`[data-dia="${day}"][data-campo="${campo}"]`);
          input.disabled=day>dias;
          const fecha = new Date(year,month-1,day);
          const finDeSemana = fecha.getDay()===0 || fecha.getDay()===6;
          const clave = `${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
          const laborable = day<=dias && !finDeSemana && !fechas.has(`${year}-${clave}`);
          input.value=laborable ? (campo==='mi'?'10:00':campo==='mf'?'12:00':'') : '';
          input.closest('tr').style.background = day>dias ? '#eee' : (!laborable ? '#fff3e8' : '');
        }
      }
    }
    await establecerHorarioPredeterminado();
    overlay.querySelector('#pa-mes').readOnly=true; // Siempre coincide con el mes visualizado.
    overlay.querySelector('#pa-cerrar').addEventListener('click',()=>overlay.remove());
    overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove();});
    overlay.querySelector('#pa-form').addEventListener('submit',e=>{
      e.preventDefault();
      const val=id=>overlay.querySelector('#pa-'+id).value.trim();
      const mes=val('mes'); if(!/^\d{4}-\d{2}$/.test(mes)){overlay.querySelector('#pa-error').textContent='Selecciona un mes válido.';return;}
      const [ano,m]=mes.split('-').map(Number), dias=new Date(ano,m,0).getDate();
      const datos=Array.from({length:31},(_,i)=>Object.fromEntries(['mi','mf','ti','tf'].map(k=>[k,tbody.querySelector(`[data-dia="${i+1}"][data-campo="${k}"]`).value])));
      for(let i=0;i<31;i++){const d=datos[i];if(i>=dias&&Object.values(d).some(Boolean)){overlay.querySelector('#pa-error').textContent='Hay horarios en días que no existen en el mes.';return;}if((!!d.mi!==!!d.mf)||(!!d.ti!==!!d.tf)){overlay.querySelector('#pa-error').textContent=`Completa inicio y fin del día ${i+1}.`;return;}}
      const nombres=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      let tm=0,tt=0;
      const filas=datos.map((d,i)=>{const a=dur(d.mi,d.mf),b=dur(d.ti,d.tf);tm+=a;tt+=b;return `<tr><td class="dia">${i+1}</td><td>${esc(d.mi)}</td><td></td><td>${esc(d.mf)}</td><td></td><td>${a?String(a/60).replace('.',','):''}</td><td>${esc(d.ti)}</td><td></td><td>${esc(d.tf)}</td><td></td><td>${b?String(b/60).replace('.',','):''}</td></tr>`;}).join('');
      const popup=window.open('','_blank');if(!popup){overlay.querySelector('#pa-error').textContent='Permite ventanas emergentes para imprimir el parte.';return;}
      const cab=(titulo,items)=>`<section><div class="seccion">${titulo}</div>${items.map(([k,v])=>`<div class="dato"><b>${k}</b><span>${esc(v)}</span></div>`).join('')}</section>`;
      popup.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Parte actividad ${esc(mes)}</title><style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font:9px Arial,sans-serif;color:#111;margin:0}.ident{display:grid;grid-template-columns:1.25fr 1fr;border:1px solid #222;min-height:35mm}.ident section+section{border-left:2px solid #222}.seccion{background:#292929;color:white;text-align:center;padding:4px}.dato{display:flex;gap:7px;padding:5px 6px;border-bottom:1px solid #ddd}.dato b{width:65px}.dato span{flex:1}.mes{text-align:right;font-size:12px;font-weight:bold;margin:4px 0}table{border-collapse:collapse;width:100%;table-layout:fixed}th{background:#303030;color:white;font-weight:normal;font-size:8px;padding:4px 1px;border:1px solid #333}td{height:5.55mm;border:1px solid #333;text-align:center;font-size:8px}.dia{background:#303030;color:white;width:7%}.firmas{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10mm 8mm 0}.firma{border:1px solid #222;height:31mm;padding:5px;font-weight:bold}.acciones{padding:10px;background:#eee;text-align:center}@media print{.acciones{display:none}} </style></head><body><div class="acciones"><button onclick="window.print()">Imprimir o guardar como PDF</button></div><div class="ident">${cab('Datos identificativos Empresa',[['NOMBRE',val('empresa')],['DIRECCIÓN',val('direccionEmpresa')],['CCC',val('ccc')]])}${cab('Datos identificativos trabajador',[['NOMBRE',val('trabajador')],['DNI',val('dni')],['DIRECCIÓN',val('direccionTrabajador')]])}</div><div class="mes">${nombres[m-1]} ${ano}</div><table><colgroup><col style="width:7%">${Array(10).fill('<col style="width:9.3%">').join('')}</colgroup><thead><tr><th rowspan="2">CD</th><th colspan="5">MAÑANA</th><th colspan="5">TARDE</th></tr><tr>${Array(2).fill('<th>Hora inicio</th><th>Firma</th><th>Hora fin</th><th>Firma</th><th>HT</th>').join('')}</tr></thead><tbody>${filas}<tr><td colspan="5" style="text-align:right;background:#eee">Total horas mañana</td><td>${fmt(tm)}</td><td colspan="4" style="text-align:right;background:#eee">Total horas tarde</td><td>${fmt(tt)}</td></tr></tbody></table><div class="firmas"><div class="firma">Fdo. Empresa</div><div class="firma">Fdo. Trabajador</div></div></body></html>`);
      popup.document.close();
    });
  }
  function insertar(){if(document.getElementById('pa-boton'))return true;const original=buscarBoton();if(!original)return false;const boton=document.createElement('button');boton.id='pa-boton';boton.type='button';boton.textContent='Parte actividad';boton.className=original.className;boton.style.marginLeft='8px';boton.addEventListener('click',abrir);original.insertAdjacentElement('afterend',boton);return true;}
  if(!insertar()){const obs=new MutationObserver(()=>{if(insertar())obs.disconnect();});obs.observe(document.body,{childList:true,subtree:true});setTimeout(()=>obs.disconnect(),20000);}
})();
