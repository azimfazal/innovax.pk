(function(){'use strict';
 var tabs=Array.from(document.querySelectorAll('.preview-tabs [role="tab"]'));
 function select(tab,focus){tabs.forEach(function(item){var active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;var panel=document.getElementById(item.getAttribute('aria-controls'));if(panel)panel.hidden=!active;});if(focus)tab.focus();}
 tabs.forEach(function(tab,index){tab.addEventListener('click',function(){select(tab,false);});tab.addEventListener('keydown',function(e){var next=index;if(e.key==='ArrowRight')next=(index+1)%tabs.length;else if(e.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else return;e.preventDefault();select(tabs[next],true);});});
 var toggle=document.querySelector('.nav-toggle'),nav=document.getElementById('primary-nav');
 function closeNav(){if(!nav||!toggle)return;nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');}
 if(toggle)toggle.addEventListener('click',function(){toggle.setAttribute('aria-label',toggle.getAttribute('aria-expanded')==='true'?'Close navigation':'Open navigation');});
 if(nav)nav.addEventListener('click',function(e){if(e.target.closest('a'))closeNav();});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav&&nav.classList.contains('open')){closeNav();toggle.focus();}});
})();
