'use strict';
const fs=require('node:fs');
const path=require('node:path');
// Exercise exactly the shared production functions, not a parallel mock renderer.
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r\n/g,'\n');
function source(name){
 const lines=html.split('\n'),start=lines.findIndex(line=>line.startsWith('  function '+name+'('));
 if(start<0)throw Error('Missing shared workout component: '+name);
 if(lines[start].trimEnd().endsWith('}'))return lines[start];
 const end=lines.findIndex((line,i)=>i>start&&line==='  }');
 if(end<0)throw Error('Incomplete shared component: '+name);
 return lines.slice(start,end+1).join('\n');
}
async function installWorkoutUI(page){
 const names=['escapeHtml','renderParentSessionNotes','workoutCoaching','flattenedWorkoutItems','deliverySections','schoolWorkoutSections','athleteWorkoutDemos','hubYoutubeEmbed','compactAthleteMovement','openAthleteWorkoutDemos'];
 const clickStart=html.indexOf("  root.addEventListener('click',event=>{\n    const button=event.target.closest('[data-athlete-inline-play]');");
 const clickEnd=html.indexOf("  document.addEventListener('submit'",clickStart);
 if(clickStart<0||clickEnd<0)throw Error('Shared inline demo handlers missing');
 const script=names.map(source).join('\n')+'\nconst root=document.querySelector("#hub-root")||document.querySelector("#test");\n'+html.slice(clickStart,clickEnd)+'\nwindow.fixtureWorkoutUI={compactMovement:compactAthleteMovement,sections:deliverySections,present:(trigger,review)=>openAthleteWorkoutDemos(trigger,true,review)};';
 await page.route(/https:\/\/(?:i\.ytimg\.com|www\.youtube-nocookie\.com)\//,route=>route.fulfill({status:200,body:''}));
 await page.addScriptTag({content:script});
}
module.exports={installWorkoutUI};
