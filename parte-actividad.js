/* PracticasNC - Parte de actividad mensual. Firebase compat + FullCalendar. */
(() => {
  'use strict';
  const q = (root, selector) => root.querySelector(selector);
  const safe = value => { const div = document.createElement('div'); div.textContent = String(value ?? ''); return div.innerHTML; };
  const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const pad = n => String(n).padStart(2,'0');
  const fechaISO = (y,m,d) => `${y}-${pad(m)}-${pad(d)}`;
  const fechaValida = (s,y) => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [a,m,d] = s.split('-').map(Number), f = new Date(a,m-1,d);
    return a === y && f.getFullYear() === a && f.getMonth() === m-1 && f.getDate() === d;
  };
  const min = s => { const m = /^(\d{2}):(\d{2})$/.exec(s || ''); return m ? Number(m[1])*60+Number(m[2]) : null; };
  const duracion = (a,b) => { const x=min(a),y=min(b); return x===null||y===null ? 0 : (y-x+1440)%1440; };
  const horas = n => Number((n/60).toFixed(2)).toLocaleString('es-ES',{maximumFractionDigits:2});
  function fechaCalendario() {
    if (typeof calendar === 'undefined' || !calendar || typeof calendar.getDate !== 'function') {
      throw Error('El calendario de administración no está disponible.');
    }
    return calendar.getDate();
  }
  async function festivosDelAnio(anio) {
    if (typeof db === 'undefined') throw Error('No se ha inicializado Firestore.');
    const doc = await db.collection('Festivos').doc(String(anio)).get();
    if (!doc.exists) throw Error(`No existe el documento Festivos/${anio}.`);
    const lista = doc.data()?.fechas;
    if (!Array.isArray(lista) || !lista.length) throw Error(`Festivos/${anio}: el campo fechas debe ser un array no vacío.`);
    if (!lista.every(s => fechaValida(s,anio))) throw Error(`Festivos/${anio}: las fechas deben ser cadenas AAAA-MM-DD válidas.`);
    return new Set(lista);
  }
  async function abrirParteActividad() {
    let fecha;
    try { fecha=fechaCalendario(); } catch(err) { alert(err.message); return; }
    const anio=fecha.getFullYear(), mes=fecha.getMonth()+1, diasMes=new Date(anio,mes,0).getDate();
    document.getElementById('pa-overlay')?.remove();
    const overlay=document.createElement('div');
    overlay.id='pa-overlay';
    overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.65);padding:14px;overflow:auto;box-sizing:border-box';
    overlay.innerHTML=`<div style="max-width:900px;margin:auto;background:#fff;color:#222;border-radius:10px;padding:18px;font:14px Arial,sans-serif"><h2>Parte de actividad mensual</h2><p>Mes seleccionado: <strong>${meses[mes-1]} ${anio}</strong></p><p id="pa-aviso" role="status">Consultando festivos de Dos Hermanas en Firebase...</p><form id="pa-form"><div id="pa-datos" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px;margin:12px 0"></div><div style="overflow:auto;max-height:50vh"><table style="border-collapse:collapse;width:100%;text-align:center"><thead><tr><th rowspan="2">Día</th><th colspan="2">Mañana</th><th colspan="2">Tarde</th></tr><tr><th>Hora inicio</th><th>Hora finalización</th><th>Hora inicio</th><th>Hora finalización</th></tr></thead><tbody id="pa-filas"></tbody></table></div><p id="pa-error" role="alert" style="color:#a00"></p><button type="submit" disabled>Imprimir / Guardar PDF</button> <button type="button" id="pa-cerrar">Cancelar</button></form></div>`;
    document.body.append(overlay);
    const campos=[['empresa','Nombre empresa'],['direccionEmpresa','Dirección empresa'],['ccc','CCC'],['trabajador','Nombre trabajador'],['dni','DNI'],['direccionTrabajador','Dirección trabajador']];
    q(overlay,'#pa-datos').innerHTML=campos.map(([id,label])=>`<label style="display:grid;gap:4px">${label}<input id="pa-${id}" type="text" style="padding:7px;border:1px solid #aaa;border-radius:4px"></label>`).join('');
    const cuerpo=q(overlay,'#pa-filas');
    cuerpo.innerHTML=Array.from({length:31},(_,i)=>`<tr><td>${i+1}</td>${['mi','mf','ti','tf'].map(k=>`<td><input type="time" data-dia="${i+1}" data-campo="${k}" aria-label="${k} día ${i+1}" style="width:100%;max-width:110px"></td>`).join('')}</tr>`).join('');
    q(overlay,'#pa-cerrar').addEventListener('click',()=>overlay.remove());
    overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove();});
    let festivos;
    try {
      festivos=await festivosDelAnio(anio);
      if (!overlay.isConnected) return;
      for(let dia=1;dia<=31;dia++) {
        const f=new Date(anio,mes-1,dia), finSemana=f.getDay()===0||f.getDay()===6;
        const laborable=dia<=diasMes&&!finSemana&&!festivos.has(fechaISO(anio,mes,dia));
        const fila=cuerpo.children[dia-1];
        fila.style.background=dia>diasMes?'#eee':laborable?'#fff':'#fff0e6';
        for(const k of ['mi','mf','ti','tf']) {
          const input=fila.querySelector(`[data-campo="${k}"]`);
          input.disabled=dia>diasMes;
          input.value=laborable?(k==='mi'?'10:00':k==='mf'?'12:00':''):'';
        }
      }
      q(overlay,'#pa-aviso').textContent='Horarios rellenados: 10:00 a 12:00 en días laborables. Festivos y fines de semana en blanco.';
      q(overlay,'button[type="submit"]').disabled=false;
    } catch(err) {
      console.error('Parte actividad: error consultando festivos',err);
      q(overlay,'#pa-aviso').textContent=`No se puede generar el parte: ${err.message}`;
      return;
    }
    q(overlay,'#pa-form').addEventListener('submit',event=>{
      event.preventDefault();
      const valor=id=>q(overlay,`#pa-${id}`).value.trim();
      const datos=Array.from({length:31},(_,i)=>Object.fromEntries(['mi','mf','ti','tf'].map(k=>[k,cuerpo.querySelector(`[data-dia="${i+1}"][data-campo="${k}"]`).value])));
      for(let i=0;i<diasMes;i++) {
        const d=datos[i];
        if ((!!d.mi!==!!d.mf)||(!!d.ti!==!!d.tf)) { q(overlay,'#pa-error').textContent=`Completa las dos horas del día ${i+1}.`; return; }
      }
      const win=window.open('','_blank');
      if (!win) { q(overlay,'#pa-error').textContent='Permite ventanas emergentes para imprimir.'; return; }
      let totalM=0,totalT=0;
      const filas=datos.map((d,i)=>{
        const a=i<diasMes?duracion(d.mi,d.mf):0,b=i<diasMes?duracion(d.ti,d.tf):0;
        totalM+=a;totalT+=b;
        return `<tr><td class="dia">${i+1}</td><td>${safe(d.mi)}</td><td></td><td>${safe(d.mf)}</td><td></td><td>${a?horas(a):''}</td><td>${safe(d.ti)}</td><td></td><td>${safe(d.tf)}</td><td></td><td>${b?horas(b):''}</td></tr>`;
      }).join('');
      const bloque=(titulo,items)=>`<section><div class="banda">${titulo}</div>${items.map(([k,v])=>`<div class="dato"><b>${k}</b><span>${safe(v)}</span></div>`).join('')}</section>`;
      win.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Parte actividad ${anio}-${pad(mes)}</title><style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font:9px Arial,sans-serif;color:#111;margin:0}.ident{display:grid;grid-template-columns:1.25fr 1fr;border:1px solid #222;min-height:35mm}.ident section+section{border-left:2px solid #222}.banda{background:#292929;color:#fff;text-align:center;padding:4px}.dato{display:flex;gap:7px;padding:5px 6px;border-bottom:1px solid #ddd}.dato b{width:65px}.dato span{flex:1}.mes{text-align:right;font-size:12px;font-weight:bold;margin:4px 0}table{border-collapse:collapse;width:100%;table-layout:fixed}th{background:#303030;color:white;font-weight:normal;font-size:8px;padding:4px 1px;border:1px solid #333}td{height:5.55mm;border:1px solid #333;text-align:center;font-size:8px}.dia{background:#303030;color:white;width:7%}.firmas{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10mm 8mm 0}.firma{border:1px solid #222;height:31mm;padding:5px;font-weight:bold}.acciones{padding:10px;background:#eee;text-align:center}@media print{.acciones{display:none}}</style></head><body><div class="acciones"><button onclick="window.print()">Imprimir / Guardar PDF</button></div><div class="ident">${bloque('Datos identificativos Empresa',[['NOMBRE',valor('empresa')],['DIRECCIÓN',valor('direccionEmpresa')],['CCC',valor('ccc')]])}${bloque('Datos identificativos trabajador',[['NOMBRE',valor('trabajador')],['DNI',valor('dni')],['DIRECCIÓN',valor('direccionTrabajador')]])}</div><div class="mes">${meses[mes-1]} ${anio}</div><table><colgroup><col style="width:7%">${Array(10).fill('<col style="width:9.3%">').join('')}</colgroup><thead><tr><th rowspan="2">CD</th><th colspan="5">MAÑANA</th><th colspan="5">TARDE</th></tr><tr>${Array(2).fill('<th>Hora inicio</th><th>Firma</th><th>Hora finalización</th><th>Firma</th><th>HT</th>').join('')}</tr></thead><tbody>${filas}<tr><td colspan="5">Total horas mañana</td><td>${horas(totalM)}</td><td colspan="4">Total horas tarde</td><td>${horas(totalT)}</td></tr></tbody></table><div class="firmas"><div class="firma">Fdo. Empresa</div><div class="firma">Fdo. Trabajador</div></div></body></html>`);
      win.document.close();
    });
  }
  function instalar() {
    if(document.getElementById('pa-boton'))return true;
    const original=document.getElementById('descargar-pdf')||[...document.querySelectorAll('button')].find(b=>b.textContent.trim().toLowerCase()==='parte semanal');
    if(!original)return false;
    const boton=document.createElement('button');boton.id='pa-boton';boton.type='button';boton.textContent='Parte actividad';boton.className=original.className;boton.style.marginLeft='8px';boton.addEventListener('click',abrirParteActividad);original.insertAdjacentElement('afterend',boton);return true;
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',instalar,{once:true});
  else instalar();
})();
