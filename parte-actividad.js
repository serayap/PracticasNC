/* Parte de actividad mensual - PracticasNC */
(() => {
'use strict';
const EMPRESA={nombre:'NUEVOS CONDUCTORES',direccion:'HUERTA PALACIOS S/N',ccc:''};
const TRABAJADOR={nombre:'CARLOS LUIS PEREZ PAYARES',dni:'31329917F',direccion:'C / GELVES, 1, PORTAL 1, 1º D Dos Hermanas'};
const meses=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const pad=n=>String(n).padStart(2,'0');
const iso=(y,m,d)=>`${y}-${pad(m)}-${pad(d)}`;
const validar=(s,y)=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [a,m,d]=s.split('-').map(Number),f=new Date(a,m-1,d);return a===y&&f.getFullYear()===a&&f.getMonth()===m-1&&f.getDate()===d;};
const minutos=s=>{const m=/^(\d{2}):(\d{2})$/.exec(s||'');return m?Number(m[1])*60+Number(m[2]):null;};
const duracion=(a,b)=>{const x=minutos(a),y=minutos(b);return x===null||y===null?0:(y-x+1440)%1440;};
const horas=n=>Number((n/60).toFixed(2)).toLocaleString('es-ES',{maximumFractionDigits:2});
async function cargarPdf(){
 if(window.jspdf?.jsPDF)return window.jspdf.jsPDF;
 if(!document.getElementById('pa-jspdf')){
  const script=document.createElement('script');script.id='pa-jspdf';script.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';document.head.append(script);
 }
 await new Promise((resolve,reject)=>{
  const script=document.getElementById('pa-jspdf');
  if(window.jspdf?.jsPDF){resolve();return;}
  script.addEventListener('load',resolve,{once:true});script.addEventListener('error',()=>reject(Error('No se pudo cargar jsPDF. Comprueba tu conexión.')),{once:true});
 });
 if(!window.jspdf?.jsPDF)throw Error('No se ha cargado jsPDF.');
 return window.jspdf.jsPDF;
}
function generarPdf(jsPDF, anio, mes, datos) {

    // Crear documento A4 vertical
    const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const x = 10;
    const ancho = 190;

    pdf.setDrawColor(50);
    pdf.setLineWidth(0.2);

    // ==========================================
    // CABECERAS EMPRESA Y TRABAJADOR
    // ==========================================

    const cabecera = (x0, w, titulo, campos) => {

        pdf.setFillColor(45, 45, 45);
        pdf.rect(x0, 10, w, 7, 'F');

        pdf.setTextColor(255);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);

        pdf.text(titulo, x0 + w / 2, 14.7, {
            align: 'center'
        });

        pdf.setTextColor(0);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);

        campos.forEach(([etiqueta, valor], i) => {

            const yy = 22 + i * 8;

            pdf.text(etiqueta, x0 + 2, yy);

            pdf.text(
                String(valor || ''),
                x0 + 26,
                yy,
                { maxWidth: w - 29 }
            );
        });

        pdf.rect(x0, 10, w, 36);
    };

    // Datos de la empresa
    cabecera(
        10,
        94,
        'Datos identificativos Empresa',
        [
            ['Nombre:', EMPRESA.nombre],
            ['Dirección:', EMPRESA.direccion],
            ['CCC:', EMPRESA.ccc]
        ]
    );

    // Datos del trabajador
    cabecera(
        104,
        96,
        'Datos identificativos trabajador',
        [
            ['Nombre:', TRABAJADOR.nombre],
            ['DNI:', TRABAJADOR.dni],
            ['Dirección:', TRABAJADOR.direccion]
        ]
    );

    // ==========================================
    // MES Y AÑO
    // ==========================================

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);

    pdf.text(
        `${meses[mes - 1]} ${anio}`,
        200,
        53,
        { align: 'right' }
    );

    // ==========================================
    // CONFIGURACIÓN DE LA TABLA
    // ==========================================

    const col = [
        10, 22, 40, 56, 74, 90,
        104, 122, 138, 156, 172, 200
    ];

    const rowH = 5.2;
    const y0 = 58;

    // Cabecera oscura
    pdf.setFillColor(48, 48, 48);

    pdf.rect(
        x,
        y0,
        ancho,
        13,
        'F'
    );

    pdf.setTextColor(255);
    pdf.setFontSize(7.5);

    // Títulos principales
    pdf.text('DÍA', 16, y0 + 8, {
        align: 'center'
    });

    pdf.text('MAÑANA', 63, y0 + 4, {
        align: 'center'
    });

    pdf.text('TARDE', 152, y0 + 4, {
        align: 'center'
    });

    // Subcabeceras
    const etiquetas = [
        'Hora inicio',
        'Firma',
        'Hora final',
        'Firma',
        'HT',
        'Hora inicio',
        'Firma',
        'Hora final',
        'Firma',
        'HT'
    ];

    for (let i = 0; i < 10; i++) {

        pdf.text(
            etiquetas[i],
            (col[i + 1] + col[i + 2]) / 2,
            y0 + 10.5,
            {
                align: 'center',
                maxWidth: col[i + 2] - col[i + 1] - 1
            }
        );
    }

    // ==========================================
    // FILAS DE LOS DÍAS
    // ==========================================

    pdf.setTextColor(0);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);

    let tm = 0;
    let tt = 0;

    for (let i = 0; i < 31; i++) {

        const yy = y0 + 13 + i * rowH;
        const d = datos[i];

        // Bordes normales
        pdf.setDrawColor(80);
        pdf.setLineWidth(0.2);

        pdf.rect(
            x,
            yy,
            ancho,
            rowH
        );

        // Líneas verticales de las columnas
        for (let j = 1; j < col.length - 1; j++) {

            // La separación central se dibujará después
            if (col[j] === 104) {
                continue;
            }

            pdf.line(
                col[j],
                yy,
                col[j],
                yy + rowH
            );
        }

        // Calcular horas
        const a = duracion(d.mi, d.mf);
        const b = duracion(d.ti, d.tf);

        tm += a;
        tt += b;

        const vals = [
            String(i + 1),
            d.mi,
            '',
            d.mf,
            '',
            a ? horas(a) : '',
            d.ti,
            '',
            d.tf,
            '',
            b ? horas(b) : ''
        ];

        // Escribir datos de la fila
        vals.forEach((v, j) => {

            if (v) {

                pdf.text(
                    v,
                    (col[j] + col[j + 1]) / 2,
                    yy + 4,
                    { align: 'center' }
                );
            }
        });
    }

    // ==========================================
    // SEPARACIÓN GRUESA ENTRE MAÑANA Y TARDE
    // ==========================================

    pdf.setDrawColor(0, 0, 0);

    // Grosor de la línea central: 1,2 mm
    pdf.setLineWidth(1.2);

    // Línea desde la cabecera hasta el último día
    pdf.line(
        104,
        y0,
        104,
        y0 + 13 + 31 * rowH
    );

    // Restaurar grosor normal
    pdf.setLineWidth(0.2);

    // ==========================================
    // TOTALES DE HORAS
    // ==========================================

    const yt = y0 + 13 + 31 * rowH;

    pdf.rect(
        10,
        yt,
        190,
        8
    );

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);

    pdf.text(
        `Total horas mañana: ${horas(tm)}`,
        15,
        yt + 5.5
    );

    pdf.text(
        `Total horas tarde: ${horas(tt)}`,
        110,
        yt + 5.5
    );

    // ==========================================
    // FIRMAS
    // ==========================================

    pdf.setFont('helvetica', 'normal');

    // Firma empresa
    pdf.rect(
        18,
        yt + 15,
        78,
        28
    );

    // Firma trabajador
    pdf.rect(
        114,
        yt + 15,
        78,
        28
    );

    pdf.text(
        'Fdo. Empresa',
        21,
        yt + 20
    );

    pdf.text(
        'Fdo. Trabajador',
        117,
        yt + 20
    );

    // ==========================================
    // DESCARGAR PDF DIRECTAMENTE
    // ==========================================

    pdf.save(
        `Parte actividad ${anio}-${pad(mes)}.pdf`
    );
}
async function abrir(){
 if(typeof calendar==='undefined'||!calendar||typeof calendar.getDate!=='function'){alert('El calendario no está disponible.');return;}
 const fecha=calendar.getDate(),anio=fecha.getFullYear(),mes=fecha.getMonth()+1,ultimo=new Date(anio,mes,0).getDate();
 document.getElementById('pa-overlay')?.remove();
 const modal=document.createElement('div');modal.id='pa-overlay';modal.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#0009;overflow:auto;padding:14px;box-sizing:border-box';
 modal.innerHTML=`<div style="max-width:900px;margin:auto;background:#fff;color:#222;border-radius:10px;padding:18px;font:14px Arial,sans-serif"><h2>Parte de actividad mensual</h2><p>Mes del calendario: <b>${meses[mes-1]} ${anio}</b></p><p id="pa-aviso" role="status">Consultando festivos...</p><form id="pa-form"><div style="max-height:55vh;overflow:auto"><table style="width:100%;border-collapse:collapse;text-align:center"><thead><tr><th rowspan="2">Día</th><th colspan="2">Mañana</th><th colspan="2">Tarde</th></tr><tr><th>Hora inicio</th><th>Hora finalización</th><th>Hora inicio</th><th>Hora finalización</th></tr></thead><tbody id="pa-filas"></tbody></table></div><p id="pa-error" role="alert" style="color:#a00"></p><button type="submit" disabled>Guardar PDF</button> <button id="pa-cerrar" type="button">Cancelar</button></form></div>`;
 document.body.append(modal);
 const filas=modal.querySelector('#pa-filas');
 filas.innerHTML=Array.from({length:31},(_,i)=>`<tr><td>${i+1}</td>${['mi','mf','ti','tf'].map(k=>`<td><input type="time" data-dia="${i+1}" data-campo="${k}" aria-label="${k} día ${i+1}" style="width:100%;max-width:110px"></td>`).join('')}</tr>`).join('');
 modal.querySelector('#pa-cerrar').addEventListener('click',()=>modal.remove());
 modal.addEventListener('click',e=>{if(e.target===modal)modal.remove();});
 try{
  if(typeof db==='undefined')throw Error('Firestore no está inicializado.');
  const doc=await db.collection('Festivos').doc(String(anio)).get();
  if(!doc.exists)throw Error(`No existe Festivos/${anio}.`);
  const lista=doc.data()?.Fecha;
  if(!Array.isArray(lista)||!lista.length||!lista.every(s=>validar(s,anio)))throw Error(`El campo Fecha de Festivos/${anio} debe ser un array de fechas AAAA-MM-DD.`);
  if(!modal.isConnected)return;
  const festivos=new Set(lista);
  for(let dia=1;dia<=31;dia++){
   const f=new Date(anio,mes-1,dia),laboral=dia<=ultimo&&f.getDay()!==0&&f.getDay()!==6&&!festivos.has(iso(anio,mes,dia));
   const fila=filas.children[dia-1];fila.style.background=dia>ultimo?'#eee':laboral?'#fff':'#fff1e7';
   for(const k of ['mi','mf','ti','tf']){const input=fila.querySelector(`[data-campo="${k}"]`);input.disabled=dia>ultimo;input.value=laboral?(k==='mi'?'10:00':k==='mf'?'12:00':''):'';}
  }
  modal.querySelector('#pa-aviso').textContent='Días laborables: 10:00 a 12:00. Festivos y fines de semana en blanco.';
  modal.querySelector('button[type="submit"]').disabled=false;
 }catch(err){modal.querySelector('#pa-aviso').textContent=`No se puede generar el parte: ${err.message}`;return;}
 modal.querySelector('#pa-form').addEventListener('submit',async e=>{
  e.preventDefault();const error=modal.querySelector('#pa-error'),btn=modal.querySelector('button[type="submit"]');error.textContent='';
  const datos=Array.from({length:31},(_,i)=>Object.fromEntries(['mi','mf','ti','tf'].map(k=>[k,filas.querySelector(`[data-dia="${i+1}"][data-campo="${k}"]`).value])));
  for(let i=0;i<ultimo;i++){const d=datos[i];if((!!d.mi!==!!d.mf)||(!!d.ti!==!!d.tf)){error.textContent=`Completa las dos horas del día ${i+1}.`;return;}}
  btn.disabled=true;
  try{const jsPDF=await cargarPdf();generarPdf(jsPDF,anio,mes,datos);}catch(err){console.error(err);error.textContent=`No se pudo guardar el PDF: ${err.message}`;}finally{btn.disabled=false;}
 });
}
function instalar() {

    // Evitar crear el botón más de una vez
    if (document.getElementById('pa-boton')) {
        return true;
    }

    // Localizar el botón Parte semanal
    const original =
        document.getElementById('descargar-pdf') ||
        [...document.querySelectorAll('button')].find(
            b => b.textContent.trim().toLowerCase() === 'parte semanal'
        );

    if (!original) {
        return false;
    }

    // Crear el botón Parte actividad
    const btn = document.createElement('button');

    btn.id = 'pa-boton';
    btn.type = 'button';
    btn.textContent = 'Parte actividad';

    // Mantener el mismo diseño que Parte semanal
    btn.className = original.className;

    // Mantener la función de generación del parte
    btn.addEventListener('click', abrir);

    // Crear un contenedor para ambos botones
    const contenedor = document.createElement('div');

    contenedor.id = 'contenedor-partes';

    contenedor.style.display = 'flex';
    contenedor.style.flexDirection = 'row';
    contenedor.style.alignItems = 'center';
    contenedor.style.justifyContent = 'center';
    contenedor.style.gap = '10px';
    contenedor.style.flexWrap = 'nowrap';
    contenedor.style.width = '100%';

    // Colocar el contenedor en la posición de Parte semanal
    original.parentNode.insertBefore(contenedor, original);

    // Introducir los dos botones en el contenedor
    contenedor.appendChild(original);
    contenedor.appendChild(btn);

    // Eliminar márgenes que puedan desalinearlos
    original.style.margin = '0';
    btn.style.margin = '0';

    // Mantener ambos botones en la misma fila
    original.style.flex = '0 1 auto';
    btn.style.flex = '0 1 auto';

    return true;
}

// Ejecutar cuando el documento esté preparado
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', instalar, { once: true });
} else {
    instalar();
}

})();
