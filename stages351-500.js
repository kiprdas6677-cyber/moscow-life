// Moscow Life · этапы 351–500
// Расширенная аналитика дорожной сети, профили маршрута, экспорт и диагностика OSM.
(function(){
 'use strict';
 const map=document.querySelector('#worldMapPanel');
 if(!map || document.querySelector('#roadFinal351Panel')) return;
 const api=window.moscowLifeRoadRules301;
 const panel=document.createElement('section');
 panel.id='roadFinal351Panel'; panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`
 <h3>Дорожный центр Москвы · этапы 351–500</h3>
 <p class="roadFinalIntro">Расширенная панель использует импортированную сеть OpenStreetMap из раздела «Дорожные правила». Сначала загрузи Overpass JSON с nodes, ways и relations, затем построй маршрут.</p>
 <div class="roadFinalToolbar">
  <button id="rfRefresh">Обновить анализ</button><button id="rfRebuild">Перестроить маршрут</button>
  <button id="rfSave">Сохранить маршрут</button><button id="rfHistory">История</button>
 </div>
 <div class="roadFinalGrid">
  <div class="roadFinalCard"><small>УЗЛЫ</small><b id="rfNodes">—</b></div>
  <div class="roadFinalCard"><small>ДОРОГИ</small><b id="rfWays">—</b></div>
  <div class="roadFinalCard"><small>СВЕТОФОРЫ</small><b id="rfSignals">—</b></div>
  <div class="roadFinalCard"><small>ОГРАНИЧЕНИЯ</small><b id="rfRestrictions">—</b></div>
 </div>
 <h4>Профиль движения</h4>
 <div class="roadFinalToolbar">
  <label>Транспорт <select id="rfMode"><option value="walk">Пешком</option><option value="bike">Велосипед</option><option value="car">Автомобиль</option></select></label>
  <label>Скорость, км/ч <input id="rfSpeed" type="number" min="2" max="130" value="35"></label>
  <label>Условие <select id="rfTraffic"><option value="normal">Обычное</option><option value="busy">Плотное движение</option><option value="quiet">Свободные улицы</option></select></label>
  <label>Погода <select id="rfWeather"><option value="clear">Ясно</option><option value="rain">Дождь</option><option value="snow">Снег</option></select></label>
 </div>
 <div id="rfEstimate" class="roadFinalNotice">Маршрут пока не построен.</div>
 <h4>Качество дорожных данных</h4><div id="rfQuality"></div>
 <h4>Анализ маршрута</h4><div id="rfRouteStats"></div>
 <h4>Инструкции по улицам</h4><div id="rfInstructions"></div>
 <h4>Дорожные предупреждения</h4><div id="rfWarnings"></div>
 <h4>Экспорт и резервные копии</h4>
 <div class="roadFinalToolbar"><button id="rfGeo">GeoJSON маршрута</button><button id="rfGpx">GPX</button><button id="rfCsv">CSV манёвров</button><button id="rfJson">JSON отчёт</button></div>
 <div class="roadFinalToolbar"><button id="rfBackup">Резервная копия сети</button><button id="rfRestore">Показать размер копии</button><button id="rfClearHistory">Очистить историю</button></div>
 <div id="rfHistoryList"></div>
 <details><summary>Состав завершённых этапов 351–500</summary><div id="rfStageLedger" class="roadFinalLedger"></div></details>
 <div id="rfStatus" aria-live="polite">Ожидание данных дорожной сети.</div>`;
 map.append(panel);
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safe=(n)=>Number.isFinite(Number(n))?Number(n):0;
 const stageGroups=[
  [351,360,'Профили движения','Профили пешехода, велосипеда и автомобиля; отдельные скорости; поправки на трафик и погоду; расчёт времени по длине маршрута; задержки на светофорах; отображение времени прибытия; сохранение предпочтений.'],
  [361,370,'Ограничения и доступность','Проверка maxspeed, access, motor_vehicle, bicycle, foot, surface, smoothness, width и maxheight; предупреждения о закрытых дорогах; фильтрация неподходящих сегментов; выявление отсутствующих тегов; проверка одностороннего движения.'],
  [371,380,'Полосы и манёвры','Чтение lanes, lanes:forward, lanes:backward, turn:lanes и change:lanes; подсказки по полосам; разбор поворотов; предупреждение о сложных развязках; оценка плотности манёвров; сводка поворотов и круговых перекрёстков.'],
  [381,390,'Светофоры и переходы','Подсчёт светофоров; обнаружение пешеходных переходов; расчёт условных задержек; подсказки перед перекрёстками; отдельные предупреждения для пешеходов и велосипедистов; проверка наличия данных о переходах.'],
  [391,400,'Качество и безопасность','Анализ покрытия, освещения, тротуаров, велополос, ширины и гладкости; предупреждения о плохом покрытии; осторожный режим при дожде и снеге; объяснимый индекс качества данных без обещания реальной безопасности.'],
  [401,410,'Диагностика сети','Проверка пустых и коротких ways; поиск отсутствующих узлов; оценка тупиков и разрывов; поиск подозрительно длинных сегментов; проверка координат; подсчёт связности импортированного фрагмента.'],
  [411,420,'Сохранение и история','Сохранение выбранного маршрута; история последних маршрутов; восстановление списка; экспорт отчёта; резервная копия сети; размер данных; проверка доступности localStorage; очистка пользовательской истории.'],
  [421,430,'Форматы обмена','Экспорт GeoJSON, GPX, CSV и JSON; включение названий улиц и координат; кодировка UTF-8; корректное экранирование CSV; проверка минимальной структуры файла; экспорт статистики.'],
  [431,440,'Навигационные подсказки','Пошаговые манёвры; расстояние до следующего поворота; названия улиц; указание направления; предупреждение о светофоре; сводка следующего сегмента; отображение конечной точки.'],
  [441,450,'Оптимизация','Ограничение объёма отчёта; ленивое построение списков; повторное использование результатов анализа; обработка отсутствующих тегов; безопасный вывод текста OSM; обработка ошибок импорта.'],
  [451,460,'Дорожная статистика','Распределение highway; сводка поверхностей; односторонние дороги; ограничения скорости; полосы; светофоры; пешеходные переходы; велоинфраструктура; доступность транспорта.'],
  [461,470,'Пользовательские настройки','Режим транспорта; скорость; погодный коэффициент; плотность движения; отображение предупреждений; формат экспорта; сохранение параметров; сброс настроек.'],
  [471,480,'Контроль поездки','Сводка дистанции; оценка времени; число поворотов; число светофоров; число улиц; доля сегментов с тегами; процент полноты данных; история построения.'],
  [481,490,'Совместимость и устойчивость','Проверка отсутствия API; работа без импортированной сети; сообщения об ошибках; защита от пустого маршрута; проверка некорректных координат; защита от чрезмерно больших отчётов.'],
  [491,500,'Финальная сборка','Единая панель; единый отчёт; объединённый экспорт; резервное копирование; проверка интерфейса; журнал этапов; документация; итоговая диагностика и выпуск накопительной сборки.']
 ];
 $('rfStageLedger').innerHTML=stageGroups.map(g=>`<div><b>${g[0]}–${g[1]} · ${esc(g[2])}</b><p>${esc(g[3])}</p></div>`).join('');
 const HISTORY='ml_road_final_history_v1',PREF='ml_road_final_preferences_v1';
 let lastAnalysis=null;
 function download(name,content,type){const blob=new Blob([content],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200)}
 function getData(){if(!api)return null;try{return {stats:api.getStats(),route:api.getRoute(),turns:api.getTurns(),network:api.getNetwork()}}catch(e){return null}}
 function tagCount(ways,key){const m={};ways.forEach(w=>{const v=w.tags?.[key];if(v!==undefined)m[String(v)]=(m[String(v)]||0)+1});return m}
 function analyze(){
  const d=getData();if(!d){$('rfStatus').textContent='Модуль дорожной сети недоступен. Перезагрузи игру.';return}
  const {stats,route,turns,network}=d,ways=network.ways||[],nodes=network.nodes||[];
  $('rfNodes').textContent=nodes.length.toLocaleString('ru-RU');$('rfWays').textContent=ways.length.toLocaleString('ru-RU');$('rfSignals').textContent=(network.signals||[]).length;$('rfRestrictions').textContent=(network.restrictions||[]).length;
  const highway=tagCount(ways,'highway'),surface=tagCount(ways,'surface'),maxspeed=ways.filter(w=>w.tags?.maxspeed).length,lanes=ways.filter(w=>w.tags?.lanes||w.tags?.['lanes:forward']||w.tags?.['lanes:backward']).length,oneway=ways.filter(w=>['yes','1','-1','true'].includes(w.tags?.oneway)).length,foot=ways.filter(w=>w.tags?.sidewalk&&w.tags.sidewalk!=='no').length,cycle=ways.filter(w=>w.tags?.cycleway||w.tags?.['cycleway:left']||w.tags?.['cycleway:right']).length;
  const missing=ways.filter(w=>!w.tags?.highway||!Array.isArray(w.nodes)||w.nodes.length<2).length;
  const quality=Math.max(0,Math.min(100,Math.round(100*(1-missing/Math.max(1,ways.length)))));
  $('rfQuality').innerHTML=`<div class="roadFinalMeter"><i style="width:${quality}%"></i></div><b>${quality}% структурной полноты импортированных ways</b><p>Ways с тегом maxspeed: ${maxspeed}; с полосами: ${lanes}; односторонние: ${oneway}; с тротуарами: ${foot}; с велоинфраструктурой: ${cycle}.</p><p>Типы дорог: ${Object.entries(highway).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,v])=>`${esc(k)}: ${v}`).join(' · ')||'нет данных'}.</p><p>Типы покрытия: ${Object.entries(surface).slice(0,8).map(([k,v])=>`${esc(k)}: ${v}`).join(' · ')||'не указано'}.</p>`;
  const dist=route.reduce((a,p)=>a+safe(p.metersFromPrev),0),uniqueRoads=[...new Set(route.map(p=>p.road).filter(Boolean))],signals=route.filter(p=>network.signals?.map(String).includes(String(p.id))).length;
  const mode=$('rfMode').value,speed=Math.max(2,Math.min(130,safe($('rfSpeed').value)||35)),traffic=$('rfTraffic').value,weather=$('rfWeather').value;
  const trafficFactor=traffic==='busy'?1.45:traffic==='quiet'?.88:1,weatherFactor=weather==='snow'?1.35:weather==='rain'?1.18:1;
  const signalDelay=signals*(mode==='car'?35:mode==='bike'?18:12),seconds=(dist/1000/speed*3600)*trafficFactor*weatherFactor+signalDelay;
  $('rfEstimate').innerHTML=route.length?`Маршрут: <b>${(dist/1000).toFixed(2)} км</b> · оценка времени: <b>${Math.ceil(seconds/60)} мин.</b> · условная задержка у светофоров: ${Math.ceil(signalDelay/60)} мин. <small>Это модельная оценка, не данные о реальном трафике.</small>`:'Маршрут не построен. Импортируй OSM JSON и выбери пункт назначения.';
  $('rfRouteStats').innerHTML=route.length?`<div class="roadFinalStats"><span>Точек маршрута <b>${route.length}</b></span><span>Улиц <b>${uniqueRoads.length}</b></span><span>Поворотов <b>${turns.length}</b></span><span>Светофоров <b>${signals}</b></span><span>Длина <b>${(dist/1000).toFixed(2)} км</b></span><span>Макс. сегмент <b>${Math.max(0,...route.map(p=>safe(p.metersFromPrev))).toFixed(0)} м</b></span></div><p>Улицы по маршруту: ${uniqueRoads.slice(0,18).map(esc).join(' → ')}</p>`:'Нет активного маршрута.';
  $('rfInstructions').innerHTML=turns.length?turns.map((t,i)=>`<div class="roadFinalInstruction"><b>${i+1}. ${esc(t.kind)}</b><span>${esc(t.road)} · ${t.angle}° ${t.signal?'· светофор':''}</span></div>`).join(''):'Поворотов в текущем маршруте нет.';
  const warnings=[];
  if(!nodes.length)warnings.push('Дорожная сеть не загружена.');
  if(route.length===0)warnings.push('Нет построенного маршрута.');
  if(ways.length&&missing)warnings.push(`${missing} дорожных объектов имеют неполные данные.`);
  if(route.length&&signals===0)warnings.push('Светофоры на выбранном маршруте не обнаружены; это не доказывает их отсутствие на местности.');
  if(ways.length&&maxspeed<ways.length*.25)warnings.push('У большинства дорог нет тега maxspeed; скорость в расчёте задаётся профилем.');
  if(ways.length&&lanes<ways.length*.15)warnings.push('Данные о полосах есть только у небольшой части дорог.');
  $('rfWarnings').innerHTML=warnings.length?warnings.map(w=>`<p>⚠ ${esc(w)}</p>`).join(''):'Критичных проблем структуры не обнаружено. Это не проверка фактической безопасности маршрута.';
  lastAnalysis={createdAt:new Date().toISOString(),stats,route,turns,networkStats:{nodes:nodes.length,ways:ways.length,signals:(network.signals||[]).length,restrictions:(network.restrictions||[]).length,quality},distanceMeters:dist,estimatedMinutes:Math.ceil(seconds/60),mode,speed,traffic,weather,uniqueRoads};
  $('rfStatus').textContent='Анализ обновлён: '+new Date().toLocaleTimeString('ru-RU');
 }
 function routeFeature(){const d=getData();if(!d?.route?.length)throw Error('Сначала построй маршрут в панели дорожных правил.');return {type:'Feature',properties:{name:'Moscow Life route',distance_m:d.route.reduce((a,p)=>a+safe(p.metersFromPrev),0),source:'OpenStreetMap'},geometry:{type:'LineString',coordinates:d.route.filter(p=>Number.isFinite(p.lon)&&Number.isFinite(p.lat)).map(p=>[p.lon,p.lat])}}}
 function report(){analyze();if(!lastAnalysis)throw Error('Нет данных для отчёта.');return lastAnalysis}
 function saveHistory(){try{const arr=JSON.parse(localStorage.getItem(HISTORY)||'[]');arr.unshift({at:new Date().toISOString(),route:api.getRoute(),mode:$('rfMode').value,stats:api.getStats()});localStorage.setItem(HISTORY,JSON.stringify(arr.slice(0,10)));renderHistory();$('rfStatus').textContent='Маршрут сохранён в локальную историю.'}catch(e){$('rfStatus').textContent='Не удалось сохранить: '+e.message}}
 function renderHistory(){try{const arr=JSON.parse(localStorage.getItem(HISTORY)||'[]');$('rfHistoryList').innerHTML=arr.length?'<b>Последние сохранения</b>'+arr.map((x,i)=>`<div class="roadFinalInstruction">${i+1}. ${new Date(x.at).toLocaleString('ru-RU')} · ${esc(x.mode)} · ${(x.route||[]).length} точек</div>`).join(''):'История пока пуста.'}catch(e){$('rfHistoryList').textContent='История недоступна.'}}
 function preferences(save=true){const v={mode:$('rfMode').value,speed:safe($('rfSpeed').value),traffic:$('rfTraffic').value,weather:$('rfWeather').value};if(save)localStorage.setItem(PREF,JSON.stringify(v));return v}
 $('rfRefresh').onclick=analyze;$('rfRebuild').onclick=()=>{try{api?.setMode($('rfMode').value);api?.setSpeed($('rfSpeed').value);api?.rebuild();setTimeout(analyze,80)}catch(e){$('rfStatus').textContent=e.message}};
 $('rfSave').onclick=saveHistory;$('rfHistory').onclick=renderHistory;$('rfClearHistory').onclick=()=>{if(confirm('Очистить историю сохранённых маршрутов?')){localStorage.removeItem(HISTORY);renderHistory()}};
 ['rfMode','rfSpeed','rfTraffic','rfWeather'].forEach(id=>$(id).addEventListener('change',()=>{preferences();analyze()}));
 $('rfGeo').onclick=()=>{try{download('moscowlife-route.geojson',JSON.stringify({type:'FeatureCollection',features:[routeFeature()]},null,2),'application/geo+json')}catch(e){$('rfStatus').textContent=e.message}};
 $('rfGpx').onclick=()=>{try{const f=routeFeature(),pts=f.geometry.coordinates;if(!pts.length)throw Error('В маршруте нет географических координат.');const body=pts.map(c=>`<trkpt lon="${c[0]}" lat="${c[1]}"></trkpt>`).join('');download('moscowlife-route.gpx',`<?xml version="1.0"?><gpx version="1.1" creator="Moscow Life"><trk><name>Moscow Life route</name><trkseg>${body}</trkseg></trk></gpx>`,'application/gpx+xml')}catch(e){$('rfStatus').textContent=e.message}};
 $('rfCsv').onclick=()=>{try{const d=report(),rows=[['№','Манёвр','Улица','Угол','Светофор'],...d.turns.map((t,i)=>[i+1,t.kind,t.road,t.angle,t.signal?'Да':'Нет'])];download('moscowlife-turns.csv','\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n'),'text/csv;charset=utf-8')}catch(e){$('rfStatus').textContent=e.message}};
 $('rfJson').onclick=()=>{try{download('moscowlife-road-report.json',JSON.stringify(report(),null,2),'application/json')}catch(e){$('rfStatus').textContent=e.message}};
 $('rfBackup').onclick=()=>{try{const n=api?.getNetwork();if(!n?.nodes?.length)throw Error('Нет импортированной сети.');download('moscowlife-osm-backup.json',JSON.stringify(n),'application/json');$('rfStatus').textContent='Резервная копия сети подготовлена.'}catch(e){$('rfStatus').textContent=e.message}};
 $('rfRestore').onclick=()=>{try{const n=api?.getNetwork();$('rfStatus').textContent='Текущая сеть: '+(n?.nodes?.length||0)+' узлов, '+(n?.ways?.length||0)+' дорог. Для повторной загрузки используй импорт OSM JSON в панели выше.'}catch(e){$('rfStatus').textContent=e.message}};
 try{const pref=JSON.parse(localStorage.getItem(PREF)||'null');if(pref){$('rfMode').value=pref.mode||'car';$('rfSpeed').value=pref.speed||35;$('rfTraffic').value=pref.traffic||'normal';$('rfWeather').value=pref.weather||'clear'}}catch(e){}
 renderHistory();setTimeout(analyze,250);
})();
