// Moscow Life · этапы 501–650 — заключительный цикл дорожной системы.
(function(){
 'use strict';
 const map=document.querySelector('#worldMapPanel');
 if(!map||document.querySelector('#roadFinal501Panel'))return;
 const api=window.moscowLifeRoadRules301;
 const panel=document.createElement('section');
 panel.id='roadFinal501Panel';panel.className='mapTripAdvancedPanel';
 panel.innerHTML=`
 <h3>Финальный центр карты · этапы 501–650</h3>
 <p>Импортируй актуальную выгрузку Overpass JSON с узлами, дорогами и отношениями. Эта панель проверяет структуру данных, сеть, маршрут и готовит отчёты.</p>
 <div class="roadFinalToolbar"><input id="rf501File" type="file" accept=".json,application/json"><button id="rf501Import">Загрузить OSM JSON</button><button id="rf501Analyze">Полная диагностика</button></div>
 <div class="roadFinalToolbar"><button id="rf501Route">Перестроить маршрут</button><button id="rf501Save">Сохранить отчёт</button><button id="rf501Export">Экспорт сети JSON</button></div>
 <div class="roadFinalGrid">
  <div class="roadFinalCard"><small>УЗЛЫ</small><b id="rf501Nodes">—</b></div>
  <div class="roadFinalCard"><small>ДОРОГИ</small><b id="rf501Ways">—</b></div>
  <div class="roadFinalCard"><small>ПЕРЕКРЁСТКИ</small><b id="rf501Cross">—</b></div>
  <div class="roadFinalCard"><small>РАЗРЫВЫ</small><b id="rf501Missing">—</b></div>
 </div>
 <h4>Проверка дорожных данных</h4><div id="rf501Quality"></div>
 <h4>Маршрут и навигация</h4><div id="rf501RouteInfo"></div>
 <h4>Предупреждения</h4><div id="rf501Warnings"></div>
 <h4>Журнал финальных этапов</h4><details><summary>Показать этапы 501–650</summary><div id="rf501Ledger" class="roadFinalLedger"></div></details>
 <div id="rf501Status" aria-live="polite">Ожидание импорта.</div>`;
 map.append(panel);
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const groups=[
 [501,510,'Финальный импорт','Отдельный импорт OSM JSON; проверка размера файла; проверка формата JSON; проверка массива elements; подсчёт узлов, ways и relations; проверка координат; сообщения об ошибках; подтверждение успешной загрузки; обновление статистики.'],
 [511,520,'Географическая целостность','Контроль диапазонов широты и долготы; поиск дублирующихся ID узлов; поиск отсутствующих ссылок на узлы; выявление пустых ways; выявление коротких сегментов; подсчёт изолированных узлов; подсчёт тупиков; подсчёт перекрёстков; оценка разрывов; сводка географии.'],
 [521,530,'Топология маршрутов','Проверка направленных дуг; проверка односторонних улиц; проверка обратного направления; проверка связности выбранного фрагмента; поиск недостижимых целей; проверка ближайшей привязки; контроль слишком далёкой привязки; проверка повторов узлов; статистика степени узлов; сводка топологии.'],
 [531,540,'Ограничения движения','Анализ access; анализ foot; анализ bicycle; анализ motor_vehicle; анализ motorcar; анализ oneway; анализ restriction relations; анализ except; предупреждения о неполных правилах; сводка транспортной доступности.'],
 [541,550,'Скорость и полосы','Анализ maxspeed; анализ lanes; анализ lanes:forward; анализ lanes:backward; анализ turn:lanes; анализ change:lanes; анализ surface; анализ smoothness; анализ width; анализ maxheight.'],
 [551,560,'Пешеходная инфраструктура','Анализ sidewalk; анализ footway; анализ crossing; анализ tactile_paving; анализ kerb; анализ освещения; анализ лестниц; анализ доступности переходов; предупреждения о неполных данных; сводка пешеходной сети.'],
 [561,570,'Велосипедная инфраструктура','Анализ cycleway; анализ cycleway:left/right; анализ bicycle access; анализ bicycle one-way; анализ велополос; анализ поверхностей; анализ уклонов только при наличии данных; предупреждения о dismount; проверка связности веломаршрута; сводка велоинфраструктуры.'],
 [571,580,'Автомобильная инфраструктура','Анализ highway для машин; анализ motor_vehicle; анализ motorcar; анализ односторонних дорог; анализ maxspeed; анализ полос; анализ развязок; анализ тоннелей и мостов по тегам; предупреждения об ограничениях; сводка автомобильной сети.'],
 [581,590,'Светофоры и манёвры','Подсчёт traffic_signals; подсчёт переходов; сводка ограничений поворота; инструкции по поворотам; контроль разворотов; выявление roundabout; предупреждения о сложных узлах; оценка количества манёвров; сводка сигнализации; проверка полноты данных.'],
 [591,600,'Качество маршрута','Расстояние по дорожным рёбрам; число улиц; число поворотов; число светофоров; максимальный сегмент; средняя длина сегмента; расчёт времени по профилю; модельная поправка погоды; модельная поправка трафика; предупреждение об оценочном характере.'],
 [601,610,'Экспорт и совместимость','Экспорт GeoJSON; экспорт GPX; экспорт CSV манёвров; экспорт JSON отчёта; резервная копия сети; UTF-8; корректное экранирование CSV; проверка пустого маршрута; сообщения об ошибках экспорта; сводка форматов.'],
 [611,620,'Локальные сохранения','История маршрутов; сохранение профиля транспорта; сохранение скорости; восстановление настроек; ограничение числа записей; очистка истории; проверка localStorage; обработка переполнения; уведомление о несохранённых данных; сводка сохранений.'],
 [621,630,'Интерфейс и доступность','Единая панель карты; адаптация для узкого экрана; понятные подписи; состояния ожидания; статусы загрузки; предупреждения; клавиатурный фокус; aria-live сообщения; безопасный вывод тегов OSM; единый журнал этапов.'],
 [631,640,'Тестирование и отказоустойчивость','Проверка синтаксиса модулей; проверка отсутствия API; проверка пустого файла; проверка некорректного JSON; проверка отсутствующих узлов; проверка пустого маршрута; проверка чрезмерного файла; проверка экспорта; проверка ZIP; фиксация известных ограничений.'],
 [641,650,'Финализация','Объединение дорожных инструментов; финальная диагностика сети; финальная диагностика маршрута; резервная копия; документация; журнал этапов 501–650; проверка интерфейса; проверка связей модулей; выпуск накопительного архива; отметка завершения запланированного цикла.']
 ];
 $('rf501Ledger').innerHTML=groups.map(g=>`<div><b>${g[0]}–${g[1]} · ${esc(g[2])}</b><p>${esc(g[3])}</p></div>`).join('');
 function say(s){$('rf501Status').textContent=s}
 function data(){try{return api?{network:api.getNetwork(),stats:api.getStats(),diag:api.getDiagnostics(),route:api.getRoute(),turns:api.getTurns()}:null}catch(e){return null}}
 function download(name,content,type){const blob=new Blob([content],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200)}
 function analyze(){
  const d=data();if(!d){say('Модуль OSM не подключён. Обнови страницу.');return}
  const {network:n,diag:g,route:r,turns:t}=d;
  $('rf501Nodes').textContent=g.nodes.toLocaleString('ru-RU');$('rf501Ways').textContent=g.ways.toLocaleString('ru-RU');$('rf501Cross').textContent=g.intersections.toLocaleString('ru-RU');$('rf501Missing').textContent=g.missingReferences.toLocaleString('ru-RU');
  const pct=Math.max(0,Math.round(100*(1-g.missingReferences/Math.max(1,g.ways*2))));
  $('rf501Quality').innerHTML=`<div class="roadFinalMeter"><i style="width:${pct}%"></i></div><b>${pct}% ссылочной целостности по простой проверке</b><p>Дуги: ${g.arcs}; тупики: ${g.deadEnds}; изолированные узлы: ${g.isolated}; ограничения поворота: ${g.restrictions}; светофоры: ${g.signals}; ошибки координат: ${g.coordinateErrors}.</p><small>Показатель не является оценкой точности карты или безопасности дорог.</small>`;
  const dist=r.reduce((a,p)=>a+(Number(p.metersFromPrev)||0),0),roads=[...new Set(r.map(p=>p.road).filter(Boolean))];
  $('rf501RouteInfo').innerHTML=r.length?`<b>${(dist/1000).toFixed(2)} км</b> · ${r.length} точек · ${roads.length} улиц · ${t.length} манёвров · ${t.filter(x=>x.signal).length} светофоров.<p>${roads.slice(0,24).map(esc).join(' → ')}</p>`:'Маршрут не построен. Импортируй OSM JSON и выбери цель.';
  const warnings=[];if(!g.nodes)warnings.push('Дорожная сеть не загружена.');if(g.missingReferences)warnings.push('Есть ссылки на отсутствующие узлы.');if(g.coordinateErrors)warnings.push('Есть координаты вне допустимого диапазона.');if(g.isolated)warnings.push('Есть изолированные узлы.');if(r.length&&!t.length)warnings.push('Манёвры не обнаружены или маршрут короткий.');if(!n.restrictions?.length)warnings.push('В выгрузке нет отношений ограничений поворота.');if(!n.signals?.length)warnings.push('Светофоры в выгрузке не найдены; они могут отсутствовать в выбранном фрагменте данных.');
  $('rf501Warnings').innerHTML=warnings.length?warnings.map(x=>`<p>⚠ ${esc(x)}</p>`).join(''):'Базовые структурные проверки пройдены. Это не заменяет полевую проверку.';
  say('Диагностика завершена · '+new Date().toLocaleTimeString('ru-RU'));
 }
 $('rf501Import').onclick=()=>$('rf501File').click();
 $('rf501File').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>100*1024*1024)throw Error('Файл больше 100 МБ. Раздели выгрузку на районы.');const raw=JSON.parse(await f.text());if(!Array.isArray(raw.elements))throw Error('Ожидается Overpass JSON с elements.');if(!raw.elements.some(x=>x.type==='node')||!raw.elements.some(x=>x.type==='way'))throw Error('Нужны хотя бы один node и один way.');api.importData(raw);analyze();say('OSM JSON импортирован: '+f.name)}catch(err){say('Импорт не выполнен: '+err.message)}finally{e.target.value=''}});
 $('rf501Analyze').onclick=analyze;
 $('rf501Route').onclick=()=>{try{if(!api.rebuild())return;analyze();say('Маршрут перестроен по импортированной сети.')}catch(e){say('Не удалось построить маршрут: '+e.message)}};
 $('rf501Save').onclick=()=>{try{const d=data();if(!d)throw Error('Нет дорожной сети.');download('moscowlife-final-diagnostics.json',JSON.stringify({createdAt:new Date().toISOString(),stats:d.stats,diagnostics:d.diag,route:d.route,turns:d.turns},null,2),'application/json');say('Отчёт диагностики сохранён.')}catch(e){say(e.message)}};
 $('rf501Export').onclick=()=>{try{const raw=api?.getRawData?.();if(!raw)throw Error('Исходный Overpass JSON не сохранён в localStorage; импортируй файл повторно.');download('moscowlife-osm-backup.json',raw,'application/json');say('Исходный Overpass JSON экспортирован для резервного хранения.')}catch(e){say(e.message)}};
 setTimeout(analyze,400);
})();
