/* Ajustes de Parte actividad para PracticasNC. Cargar despues de parte-actividad.js. */
(() => {
  'use strict';
  let ultimaVentana = null;
  const $ = (root, selector) => root.querySelector(selector);
  const fechaValida = (texto, anio) => {
    if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto) || !texto.startsWith(`${anio}-`)) return false;
    const [y,m,d] = texto.split('-').map(Number);
    const fecha = new Date(y,m-1,d);
    return fecha.getFullYear()===y && fecha.getMonth()===m-1 && fecha.getDate()===d;
  };
  async function completar(panel) {
    const campoMes = $(panel, '#pa-mes');
    const filas = $(panel, '#pa-filas');
    const aviso = $(panel, '#pa-aviso');
    const enviar = $(panel, 'button[type="submit"]');
    if (!campoMes || !filas || !aviso || !enviar) return;
    const cabeceras = [...panel.querySelectorAll('thead th')];
    // Los dos pares de campos mantienen su posicion: manana y tarde.
    for (const th of cabeceras) {
      const t = th.textContent.trim().toLowerCase();
      if (t === 'inicio mañana' || t === 'inicio tarde') th.textContent = 'Hora inicio';
      if (t === 'fin mañana' || t === 'fin tarde') th.textContent = 'Hora finalización';
    }
    const mesVisible = typeof calendar !== 'undefined' && calendar && typeof calendar.getDate === 'function' ? calendar.getDate() : null;
    if (!mesVisible) { aviso.textContent='No se ha encontrado el calendario de administración.'; enviar.disabled=true; return; }
    const anio=mesVisible.getFullYear(), mes=mesVisible.getMonth()+1;
    campoMes.value=`${anio}-${String(mes).padStart(2,'0')}`;
    campoMes.disabled=true;
    enviar.disabled=true;
    aviso.textContent='Consultando festivos de Dos Hermanas en Firebase...';
    try {
      if (typeof db==='undefined') throw new Error('Firestore no está disponible.');
      const documento=await db.collection('Festivos').doc(String(anio)).get();
      if (!documento.exists) throw new Error(`No existe Festivos/${anio}.`);
      const fechas=documento.data().fechas;
      if (!Array.isArray(fechas) || !fechas.length || !fechas.every(f=>fechaValida(f,anio))) {
        throw new Error(`El campo fechas de Festivos/${anio} debe contener cadenas AAAA-MM-DD válidas.`);
      }
      const festivos=new Set(fechas);
      const dias=new Date(anio,mes,0).getDate();
      for(let dia=1;dia<=31;dia++) {
        const fecha=new Date(anio,mes-1,dia);
        const clave=`${anio}-${String(mes).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
        const laboral=dia<=dias && fecha.getDay()!==0 && fecha.getDay()!==6 && !festivos.has(clave);
        const fila=filas.querySelector(`input[data-dia="${dia}"]`)?.closest('tr');
        if (fila) fila.style.background=dia>dias?'#eee':laboral?'':'#fff0e7';
        for(const campo of ['mi','mf','ti','tf']) {
          const input=filas.querySelector(`input[data-dia="${dia}"][data-campo="${campo}"]`);
          if (!input) continue;
          input.disabled=dia>dias;
          input.value=laboral ? (campo==='mi'?'10:00':campo==='mf'?'12:00':'') : '';
        }
      }
      aviso.textContent='Horarios cumplimentados: 10:00 a 12:00 en días laborables. Fines de semana y festivos quedan vacíos.';
      enviar.disabled=false;
    } catch(error) {
      aviso.textContent=`No se puede generar el parte: ${error.message}`;
      enviar.disabled=true;
    }
  }
  const observador=new MutationObserver(() => {
    const panel=document.getElementById('pa-overlay');
    if(panel && panel!==ultimaVentana) {ultimaVentana=panel;completar(panel);}
    if(!panel) ultimaVentana=null;
  });
  if(document.body) observador.observe(document.body,{childList:true,subtree:true});
})();
