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
 const names=['escapeHtml','renderParentSessionNotes','workoutCoaching','flattenedWorkoutItems','deliverySections','schoolWorkoutSections','athleteWorkoutDemos','hubYoutubeEmbed','compactAthleteMovement','openAthleteWorkoutDemos','schoolAthleteDelivery','hubPhaseRows','isSchoolWarmupSection','compactCompletionButton','renderParentQuickView'];
 const clickStart=html.indexOf("  root.addEventListener('click',event=>{\n    const button=event.target.closest('[data-athlete-inline-play]');");
 const clickEnd=html.indexOf("  document.addEventListener('submit'",clickStart);
 if(clickStart<0||clickEnd<0)throw Error('Shared inline demo handlers missing');
 const script=names.map(source).join('\n')+'\nconst root=document.querySelector("#hub-root")||document.querySelector("#test");\n'+html.slice(clickStart,clickEnd)+'\nfunction isSchoolReferenceViewer(){return false;} function saintsAthletePilot(){return false;} function copyWorkoutAllowed(){return false;} function isWorkoutComplete(){return false;} function sectionPlaylistLinks(){return [];} function normalizedTitle(value){return String(value||\"\").toLowerCase();} window.fixtureWorkoutUI={compactMovement:compactAthleteMovement,sections:deliverySections,sheet:(sections,day,role,refinedParent=false)=>schoolAthleteDelivery(sections,day,\"quick\",{parent:role===\"parent\",refinedParent}),privateSheet:(sections,day)=>schoolAthleteDelivery(sections,day,\"quick\"),parentSheet:renderParentQuickView,present:(trigger,review)=>openAthleteWorkoutDemos(trigger,true,review)};';
 await page.route(/https:\/\/(?:i\.ytimg\.com|www\.youtube-nocookie\.com)\//,route=>route.fulfill({status:200,body:''}));
 await page.addScriptTag({content:script});
}
module.exports={installWorkoutUI};
