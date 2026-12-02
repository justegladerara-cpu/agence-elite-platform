var he=Object.defineProperty;var ge=(u,e,n)=>e in u?he(u,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):u[e]=n;var h=(u,e,n)=>ge(u,typeof e!="symbol"?e+"":e,n);import{i as ve,r as be,j as A,L as K}from"./index-BNnIptgH.js";function U(){return{async:!1,breaks:!1,extensions:null,gfm:!0,hooks:null,pedantic:!1,renderer:null,silent:!1,tokenizer:null,walkTokens:null}}let C=U();function ie(u){C=u}const re=/[&<>"']/,xe=new RegExp(re.source,"g"),oe=/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/,Ee=new RegExp(oe.source,"g"),ke={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"},X=u=>ke[u];function b(u,e){if(e){if(re.test(u))return u.replace(xe,X)}else if(oe.test(u))return u.replace(Ee,X);return u}const qe=/(^|[^\[])\^/g;function m(u,e){let n=typeof u=="string"?u:u.source;e=e||"";const t={replace:(s,i)=>{let r=typeof i=="string"?i:i.source;return r=r.replace(qe,"$1"),n=n.replace(s,r),t},getRegex:()=>new RegExp(n,e)};return t}function Y(u){try{u=encodeURI(u).replace(/%25/g,"%")}catch{return null}return u}const z={exec:()=>null};function ee(u,e){const n=u.replace(/\|/g,(i,r,o)=>{let a=!1,c=r;for(;--c>=0&&o[c]==="\\";)a=!a;return a?"|":" |"}),t=n.split(/ \|/);let s=0;if(t[0].trim()||t.shift(),t.length>0&&!t[t.length-1].trim()&&t.pop(),e)if(t.length>e)t.splice(e);else for(;t.length<e;)t.push("");for(;s<t.length;s++)t[s]=t[s].trim().replace(/\\\|/g,"|");return t}function L(u,e,n){const t=u.length;if(t===0)return"";let s=0;for(;s<t&&u.charAt(t-s-1)===e;)s++;return u.slice(0,t-s)}function Ae(u,e){if(u.indexOf(e[1])===-1)return-1;let n=0;for(let t=0;t<u.length;t++)if(u[t]==="\\")t++;else if(u[t]===e[0])n++;else if(u[t]===e[1]&&(n--,n<0))return t;return-1}function ne(u,e,n,t){const s=e.href,i=e.title?b(e.title):null,r=u[1].replace(/\\([\[\]])/g,"$1");if(u[0].charAt(0)!=="!"){t.state.inLink=!0;const o={type:"link",raw:n,href:s,title:i,text:r,tokens:t.inlineTokens(r)};return t.state.inLink=!1,o}return{type:"image",raw:n,href:s,title:i,text:b(r)}}function we(u,e){const n=u.match(/^(\s+)(?:```)/);if(n===null)return e;const t=n[1];return e.split(`
`).map(s=>{const i=s.match(/^\s+/);if(i===null)return s;const[r]=i;return r.length>=t.length?s.slice(t.length):s}).join(`
`)}class _{constructor(e){h(this,"options");h(this,"rules");h(this,"lexer");this.options=e||C}space(e){const n=this.rules.block.newline.exec(e);if(n&&n[0].length>0)return{type:"space",raw:n[0]}}code(e){const n=this.rules.block.code.exec(e);if(n){const t=n[0].replace(/^(?: {1,4}| {0,3}\t)/gm,"");return{type:"code",raw:n[0],codeBlockStyle:"indented",text:this.options.pedantic?t:L(t,`
`)}}}fences(e){const n=this.rules.block.fences.exec(e);if(n){const t=n[0],s=we(t,n[3]||"");return{type:"code",raw:t,lang:n[2]?n[2].trim().replace(this.rules.inline.anyPunctuation,"$1"):n[2],text:s}}}heading(e){const n=this.rules.block.heading.exec(e);if(n){let t=n[2].trim();if(/#$/.test(t)){const s=L(t,"#");(this.options.pedantic||!s||/ $/.test(s))&&(t=s.trim())}return{type:"heading",raw:n[0],depth:n[1].length,text:t,tokens:this.lexer.inline(t)}}}hr(e){const n=this.rules.block.hr.exec(e);if(n)return{type:"hr",raw:L(n[0],`
`)}}blockquote(e){const n=this.rules.block.blockquote.exec(e);if(n){let t=L(n[0],`
`).split(`
`),s="",i="";const r=[];for(;t.length>0;){let o=!1;const a=[];let c;for(c=0;c<t.length;c++)if(/^ {0,3}>/.test(t[c]))a.push(t[c]),o=!0;else if(!o)a.push(t[c]);else break;t=t.slice(c);const l=a.join(`
`),p=l.replace(/\n {0,3}((?:=+|-+) *)(?=\n|$)/g,`
    $1`).replace(/^ {0,3}>[ \t]?/gm,"");s=s?`${s}
${l}`:l,i=i?`${i}
${p}`:p;const f=this.lexer.state.top;if(this.lexer.state.top=!0,this.lexer.blockTokens(p,r,!0),this.lexer.state.top=f,t.length===0)break;const v=r[r.length-1];if((v==null?void 0:v.type)==="code")break;if((v==null?void 0:v.type)==="blockquote"){const g=v,x=g.raw+`
`+t.join(`
`),q=this.blockquote(x);r[r.length-1]=q,s=s.substring(0,s.length-g.raw.length)+q.raw,i=i.substring(0,i.length-g.text.length)+q.text;break}else if((v==null?void 0:v.type)==="list"){const g=v,x=g.raw+`
`+t.join(`
`),q=this.list(x);r[r.length-1]=q,s=s.substring(0,s.length-v.raw.length)+q.raw,i=i.substring(0,i.length-g.raw.length)+q.raw,t=x.substring(r[r.length-1].raw.length).split(`
`);continue}}return{type:"blockquote",raw:s,tokens:r,text:i}}}list(e){let n=this.rules.block.list.exec(e);if(n){let t=n[1].trim();const s=t.length>1,i={type:"list",raw:"",ordered:s,start:s?+t.slice(0,-1):"",loose:!1,items:[]};t=s?`\\d{1,9}\\${t.slice(-1)}`:`\\${t}`,this.options.pedantic&&(t=s?t:"[*+-]");const r=new RegExp(`^( {0,3}${t})((?:[	 ][^\\n]*)?(?:\\n|$))`);let o=!1;for(;e;){let a=!1,c="",l="";if(!(n=r.exec(e))||this.rules.block.hr.test(e))break;c=n[0],e=e.substring(c.length);let p=n[2].split(`
`,1)[0].replace(/^\t+/,V=>" ".repeat(3*V.length)),f=e.split(`
`,1)[0],v=!p.trim(),g=0;if(this.options.pedantic?(g=2,l=p.trimStart()):v?g=n[1].length+1:(g=n[2].search(/[^ ]/),g=g>4?1:g,l=p.slice(g),g+=n[1].length),v&&/^[ \t]*$/.test(f)&&(c+=f+`
`,e=e.substring(f.length+1),a=!0),!a){const V=new RegExp(`^ {0,${Math.min(3,g-1)}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`),H=new RegExp(`^ {0,${Math.min(3,g-1)}}((?:- *){3,}|(?:_ *){3,}|(?:\\* *){3,})(?:\\n+|$)`),W=new RegExp(`^ {0,${Math.min(3,g-1)}}(?:\`\`\`|~~~)`),J=new RegExp(`^ {0,${Math.min(3,g-1)}}#`),fe=new RegExp(`^ {0,${Math.min(3,g-1)}}<(?:[a-z].*>|!--)`,"i");for(;e;){const M=e.split(`
`,1)[0];let y;if(f=M,this.options.pedantic?(f=f.replace(/^ {1,4}(?=( {4})*[^ ])/g,"  "),y=f):y=f.replace(/\t/g,"    "),W.test(f)||J.test(f)||fe.test(f)||V.test(f)||H.test(f))break;if(y.search(/[^ ]/)>=g||!f.trim())l+=`
`+y.slice(g);else{if(v||p.replace(/\t/g,"    ").search(/[^ ]/)>=4||W.test(p)||J.test(p)||H.test(p))break;l+=`
`+f}!v&&!f.trim()&&(v=!0),c+=M+`
`,e=e.substring(M.length+1),p=y.slice(g)}}i.loose||(o?i.loose=!0:/\n[ \t]*\n[ \t]*$/.test(c)&&(o=!0));let x=null,q;this.options.gfm&&(x=/^\[[ xX]\] /.exec(l),x&&(q=x[0]!=="[ ] ",l=l.replace(/^\[[ xX]\] +/,""))),i.items.push({type:"list_item",raw:c,task:!!x,checked:q,loose:!1,text:l,tokens:[]}),i.raw+=c}i.items[i.items.length-1].raw=i.items[i.items.length-1].raw.trimEnd(),i.items[i.items.length-1].text=i.items[i.items.length-1].text.trimEnd(),i.raw=i.raw.trimEnd();for(let a=0;a<i.items.length;a++)if(this.lexer.state.top=!1,i.items[a].tokens=this.lexer.blockTokens(i.items[a].text,[]),!i.loose){const c=i.items[a].tokens.filter(p=>p.type==="space"),l=c.length>0&&c.some(p=>/\n.*\n/.test(p.raw));i.loose=l}if(i.loose)for(let a=0;a<i.items.length;a++)i.items[a].loose=!0;return i}}html(e){const n=this.rules.block.html.exec(e);if(n)return{type:"html",block:!0,raw:n[0],pre:n[1]==="pre"||n[1]==="script"||n[1]==="style",text:n[0]}}def(e){const n=this.rules.block.def.exec(e);if(n){const t=n[1].toLowerCase().replace(/\s+/g," "),s=n[2]?n[2].replace(/^<(.*)>$/,"$1").replace(this.rules.inline.anyPunctuation,"$1"):"",i=n[3]?n[3].substring(1,n[3].length-1).replace(this.rules.inline.anyPunctuation,"$1"):n[3];return{type:"def",tag:t,raw:n[0],href:s,title:i}}}table(e){const n=this.rules.block.table.exec(e);if(!n||!/[:|]/.test(n[2]))return;const t=ee(n[1]),s=n[2].replace(/^\||\| *$/g,"").split("|"),i=n[3]&&n[3].trim()?n[3].replace(/\n[ \t]*$/,"").split(`
`):[],r={type:"table",raw:n[0],header:[],align:[],rows:[]};if(t.length===s.length){for(const o of s)/^ *-+: *$/.test(o)?r.align.push("right"):/^ *:-+: *$/.test(o)?r.align.push("center"):/^ *:-+ *$/.test(o)?r.align.push("left"):r.align.push(null);for(let o=0;o<t.length;o++)r.header.push({text:t[o],tokens:this.lexer.inline(t[o]),header:!0,align:r.align[o]});for(const o of i)r.rows.push(ee(o,r.header.length).map((a,c)=>({text:a,tokens:this.lexer.inline(a),header:!1,align:r.align[c]})));return r}}lheading(e){const n=this.rules.block.lheading.exec(e);if(n)return{type:"heading",raw:n[0],depth:n[2].charAt(0)==="="?1:2,text:n[1],tokens:this.lexer.inline(n[1])}}paragraph(e){const n=this.rules.block.paragraph.exec(e);if(n){const t=n[1].charAt(n[1].length-1)===`
`?n[1].slice(0,-1):n[1];return{type:"paragraph",raw:n[0],text:t,tokens:this.lexer.inline(t)}}}text(e){const n=this.rules.block.text.exec(e);if(n)return{type:"text",raw:n[0],text:n[0],tokens:this.lexer.inline(n[0])}}escape(e){const n=this.rules.inline.escape.exec(e);if(n)return{type:"escape",raw:n[0],text:b(n[1])}}tag(e){const n=this.rules.inline.tag.exec(e);if(n)return!this.lexer.state.inLink&&/^<a /i.test(n[0])?this.lexer.state.inLink=!0:this.lexer.state.inLink&&/^<\/a>/i.test(n[0])&&(this.lexer.state.inLink=!1),!this.lexer.state.inRawBlock&&/^<(pre|code|kbd|script)(\s|>)/i.test(n[0])?this.lexer.state.inRawBlock=!0:this.lexer.state.inRawBlock&&/^<\/(pre|code|kbd|script)(\s|>)/i.test(n[0])&&(this.lexer.state.inRawBlock=!1),{type:"html",raw:n[0],inLink:this.lexer.state.inLink,inRawBlock:this.lexer.state.inRawBlock,block:!1,text:n[0]}}link(e){const n=this.rules.inline.link.exec(e);if(n){const t=n[2].trim();if(!this.options.pedantic&&/^</.test(t)){if(!/>$/.test(t))return;const r=L(t.slice(0,-1),"\\");if((t.length-r.length)%2===0)return}else{const r=Ae(n[2],"()");if(r>-1){const a=(n[0].indexOf("!")===0?5:4)+n[1].length+r;n[2]=n[2].substring(0,r),n[0]=n[0].substring(0,a).trim(),n[3]=""}}let s=n[2],i="";if(this.options.pedantic){const r=/^([^'"]*[^\s])\s+(['"])(.*)\2/.exec(s);r&&(s=r[1],i=r[3])}else i=n[3]?n[3].slice(1,-1):"";return s=s.trim(),/^</.test(s)&&(this.options.pedantic&&!/>$/.test(t)?s=s.slice(1):s=s.slice(1,-1)),ne(n,{href:s&&s.replace(this.rules.inline.anyPunctuation,"$1"),title:i&&i.replace(this.rules.inline.anyPunctuation,"$1")},n[0],this.lexer)}}reflink(e,n){let t;if((t=this.rules.inline.reflink.exec(e))||(t=this.rules.inline.nolink.exec(e))){const s=(t[2]||t[1]).replace(/\s+/g," "),i=n[s.toLowerCase()];if(!i){const r=t[0].charAt(0);return{type:"text",raw:r,text:r}}return ne(t,i,t[0],this.lexer)}}emStrong(e,n,t=""){let s=this.rules.inline.emStrongLDelim.exec(e);if(!s||s[3]&&t.match(/[\p{L}\p{N}]/u))return;if(!(s[1]||s[2]||"")||!t||this.rules.inline.punctuation.exec(t)){const r=[...s[0]].length-1;let o,a,c=r,l=0;const p=s[0][0]==="*"?this.rules.inline.emStrongRDelimAst:this.rules.inline.emStrongRDelimUnd;for(p.lastIndex=0,n=n.slice(-1*e.length+r);(s=p.exec(n))!=null;){if(o=s[1]||s[2]||s[3]||s[4]||s[5]||s[6],!o)continue;if(a=[...o].length,s[3]||s[4]){c+=a;continue}else if((s[5]||s[6])&&r%3&&!((r+a)%3)){l+=a;continue}if(c-=a,c>0)continue;a=Math.min(a,a+c+l);const f=[...s[0]][0].length,v=e.slice(0,r+s.index+f+a);if(Math.min(r,a)%2){const x=v.slice(1,-1);return{type:"em",raw:v,text:x,tokens:this.lexer.inlineTokens(x)}}const g=v.slice(2,-2);return{type:"strong",raw:v,text:g,tokens:this.lexer.inlineTokens(g)}}}}codespan(e){const n=this.rules.inline.code.exec(e);if(n){let t=n[2].replace(/\n/g," ");const s=/[^ ]/.test(t),i=/^ /.test(t)&&/ $/.test(t);return s&&i&&(t=t.substring(1,t.length-1)),t=b(t,!0),{type:"codespan",raw:n[0],text:t}}}br(e){const n=this.rules.inline.br.exec(e);if(n)return{type:"br",raw:n[0]}}del(e){const n=this.rules.inline.del.exec(e);if(n)return{type:"del",raw:n[0],text:n[2],tokens:this.lexer.inlineTokens(n[2])}}autolink(e){const n=this.rules.inline.autolink.exec(e);if(n){let t,s;return n[2]==="@"?(t=b(n[1]),s="mailto:"+t):(t=b(n[1]),s=t),{type:"link",raw:n[0],text:t,href:s,tokens:[{type:"text",raw:t,text:t}]}}}url(e){var t;let n;if(n=this.rules.inline.url.exec(e)){let s,i;if(n[2]==="@")s=b(n[0]),i="mailto:"+s;else{let r;do r=n[0],n[0]=((t=this.rules.inline._backpedal.exec(n[0]))==null?void 0:t[0])??"";while(r!==n[0]);s=b(n[0]),n[1]==="www."?i="http://"+n[0]:i=n[0]}return{type:"link",raw:n[0],text:s,href:i,tokens:[{type:"text",raw:s,text:s}]}}}inlineText(e){const n=this.rules.inline.text.exec(e);if(n){let t;return this.lexer.state.inRawBlock?t=n[0]:t=b(n[0]),{type:"text",raw:n[0],text:t}}}}const Ce=/^(?:[ \t]*(?:\n|$))+/,ye=/^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/,Le=/^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/,$=/^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/,Re=/^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/,ae=/(?:[*+-]|\d{1,9}[.)])/,le=m(/^(?!bull |blockCode|fences|blockquote|heading|html)((?:.|\n(?!\s*?\n|bull |blockCode|fences|blockquote|heading|html))+?)\n {0,3}(=+|-+) *(?:\n+|$)/).replace(/bull/g,ae).replace(/blockCode/g,/(?: {4}| {0,3}\t)/).replace(/fences/g,/ {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g,/ {0,3}>/).replace(/heading/g,/ {0,3}#{1,6}/).replace(/html/g,/ {0,3}<[^\n>]+>\n/).getRegex(),O=/^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table| +\n)[^\n]+)*)/,ze=/^[^\n]+/,F=/(?!\s*\])(?:\\.|[^\[\]\\])+/,Te=m(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label",F).replace("title",/(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex(),$e=m(/^( {0,3}bull)([ \t][^\n]+?)?(?:\n|$)/).replace(/bull/g,ae).getRegex(),N="address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul",B=/<!--(?:-?>|[\s\S]*?(?:-->|$))/,Se=m("^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n+|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>\\n*|$)|<![A-Z][\\s\\S]*?(?:>\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!script|pre|style|textarea)([a-z][\\w-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</(?!script|pre|style|textarea)[a-z][\\w-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))","i").replace("comment",B).replace("tag",N).replace("attribute",/ +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex(),ue=m(O).replace("hr",$).replace("heading"," {0,3}#{1,6}(?:\\s|$)").replace("|lheading","").replace("|table","").replace("blockquote"," {0,3}>").replace("fences"," {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list"," {0,3}(?:[*+-]|1[.)]) ").replace("html","</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag",N).getRegex(),Pe=m(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace("paragraph",ue).getRegex(),G={blockquote:Pe,code:ye,def:Te,fences:Le,heading:Re,hr:$,html:Se,lheading:le,list:$e,newline:Ce,paragraph:ue,table:z,text:ze},te=m("^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr",$).replace("heading"," {0,3}#{1,6}(?:\\s|$)").replace("blockquote"," {0,3}>").replace("code","(?: {4}| {0,3}	)[^\\n]").replace("fences"," {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list"," {0,3}(?:[*+-]|1[.)]) ").replace("html","</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag",N).getRegex(),_e={...G,table:te,paragraph:m(O).replace("hr",$).replace("heading"," {0,3}#{1,6}(?:\\s|$)").replace("|lheading","").replace("table",te).replace("blockquote"," {0,3}>").replace("fences"," {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list"," {0,3}(?:[*+-]|1[.)]) ").replace("html","</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag",N).getRegex()},Ie={...G,html:m(`^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`).replace("comment",B).replace(/tag/g,"(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(),def:/^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/,heading:/^(#{1,6})(.*)(?:\n+|$)/,fences:z,lheading:/^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/,paragraph:m(O).replace("hr",$).replace("heading",` *#{1,6} *[^
]`).replace("lheading",le).replace("|table","").replace("blockquote"," {0,3}>").replace("|fences","").replace("|list","").replace("|html","").replace("|tag","").getRegex()},ce=/^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/,je=/^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/,pe=/^( {2,}|\\)\n(?!\s*$)/,Ne=/^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/,S="\\p{P}\\p{S}",Ve=m(/^((?![*_])[\spunctuation])/,"u").replace(/punctuation/g,S).getRegex(),Me=/\[[^[\]]*?\]\((?:\\.|[^\\\(\)]|\((?:\\.|[^\\\(\)])*\))*\)|`[^`]*?`|<[^<>]*?>/g,De=m(/^(?:\*+(?:((?!\*)[punct])|[^\s*]))|^_+(?:((?!_)[punct])|([^\s_]))/,"u").replace(/punct/g,S).getRegex(),Ue=m("^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)[punct](\\*+)(?=[\\s]|$)|[^punct\\s](\\*+)(?!\\*)(?=[punct\\s]|$)|(?!\\*)[punct\\s](\\*+)(?=[^punct\\s])|[\\s](\\*+)(?!\\*)(?=[punct])|(?!\\*)[punct](\\*+)(?!\\*)(?=[punct])|[^punct\\s](\\*+)(?=[^punct\\s])","gu").replace(/punct/g,S).getRegex(),Oe=m("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)[punct](_+)(?=[\\s]|$)|[^punct\\s](_+)(?!_)(?=[punct\\s]|$)|(?!_)[punct\\s](_+)(?=[^punct\\s])|[\\s](_+)(?!_)(?=[punct])|(?!_)[punct](_+)(?!_)(?=[punct])","gu").replace(/punct/g,S).getRegex(),Fe=m(/\\([punct])/,"gu").replace(/punct/g,S).getRegex(),Be=m(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme",/[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email",/[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex(),Ge=m(B).replace("(?:-->|$)","-->").getRegex(),Ze=m("^comment|^</[a-zA-Z][\\w:-]*\\s*>|^<[a-zA-Z][\\w-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment",Ge).replace("attribute",/\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex(),I=/(?:\[(?:\\.|[^\[\]\\])*\]|\\.|`[^`]*`|[^\[\]\\`])*?/,Qe=m(/^!?\[(label)\]\(\s*(href)(?:\s+(title))?\s*\)/).replace("label",I).replace("href",/<(?:\\.|[^\n<>\\])+>|[^\s\x00-\x1f]*/).replace("title",/"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex(),de=m(/^!?\[(label)\]\[(ref)\]/).replace("label",I).replace("ref",F).getRegex(),me=m(/^!?\[(ref)\](?:\[\])?/).replace("ref",F).getRegex(),He=m("reflink|nolink(?!\\()","g").replace("reflink",de).replace("nolink",me).getRegex(),Z={_backpedal:z,anyPunctuation:Fe,autolink:Be,blockSkip:Me,br:pe,code:je,del:z,emStrongLDelim:De,emStrongRDelimAst:Ue,emStrongRDelimUnd:Oe,escape:ce,link:Qe,nolink:me,punctuation:Ve,reflink:de,reflinkSearch:He,tag:Ze,text:Ne,url:z},We={...Z,link:m(/^!?\[(label)\]\((.*?)\)/).replace("label",I).getRegex(),reflink:m(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label",I).getRegex()},D={...Z,escape:m(ce).replace("])","~|])").getRegex(),url:m(/^((?:ftp|https?):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/,"i").replace("email",/[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![-_])/).getRegex(),_backpedal:/(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/,del:/^(~~?)(?=[^\s~])((?:\\.|[^\\])*?(?:\\.|[^\s~\\]))\1(?=[^~]|$)/,text:/^([`~]+|[^`~])(?:(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|https?:\/\/|ftp:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)))/},Je={...D,br:m(pe).replace("{2,}","*").getRegex(),text:m(D.text).replace("\\b_","\\b_| {2,}\\n").replace(/\{2,\}/g,"*").getRegex()},P={normal:G,gfm:_e,pedantic:Ie},R={normal:Z,gfm:D,breaks:Je,pedantic:We};class E{constructor(e){h(this,"tokens");h(this,"options");h(this,"state");h(this,"tokenizer");h(this,"inlineQueue");this.tokens=[],this.tokens.links=Object.create(null),this.options=e||C,this.options.tokenizer=this.options.tokenizer||new _,this.tokenizer=this.options.tokenizer,this.tokenizer.options=this.options,this.tokenizer.lexer=this,this.inlineQueue=[],this.state={inLink:!1,inRawBlock:!1,top:!0};const n={block:P.normal,inline:R.normal};this.options.pedantic?(n.block=P.pedantic,n.inline=R.pedantic):this.options.gfm&&(n.block=P.gfm,this.options.breaks?n.inline=R.breaks:n.inline=R.gfm),this.tokenizer.rules=n}static get rules(){return{block:P,inline:R}}static lex(e,n){return new E(n).lex(e)}static lexInline(e,n){return new E(n).inlineTokens(e)}lex(e){e=e.replace(/\r\n|\r/g,`
`),this.blockTokens(e,this.tokens);for(let n=0;n<this.inlineQueue.length;n++){const t=this.inlineQueue[n];this.inlineTokens(t.src,t.tokens)}return this.inlineQueue=[],this.tokens}blockTokens(e,n=[],t=!1){this.options.pedantic&&(e=e.replace(/\t/g,"    ").replace(/^ +$/gm,""));let s,i,r;for(;e;)if(!(this.options.extensions&&this.options.extensions.block&&this.options.extensions.block.some(o=>(s=o.call({lexer:this},e,n))?(e=e.substring(s.raw.length),n.push(s),!0):!1))){if(s=this.tokenizer.space(e)){e=e.substring(s.raw.length),s.raw.length===1&&n.length>0?n[n.length-1].raw+=`
`:n.push(s);continue}if(s=this.tokenizer.code(e)){e=e.substring(s.raw.length),i=n[n.length-1],i&&(i.type==="paragraph"||i.type==="text")?(i.raw+=`
`+s.raw,i.text+=`
`+s.text,this.inlineQueue[this.inlineQueue.length-1].src=i.text):n.push(s);continue}if(s=this.tokenizer.fences(e)){e=e.substring(s.raw.length),n.push(s);continue}if(s=this.tokenizer.heading(e)){e=e.substring(s.raw.length),n.push(s);continue}if(s=this.tokenizer.hr(e)){e=e.substring(s.raw.length),n.push(s);continue}if(s=this.tokenizer.blockquote(e)){e=e.substring(s.raw.length),n.push(s);continue}if(s=this.tokenizer.list(e)){e=e.substring(s.raw.length),n.push(s);continue}if(s=this.tokenizer.html(e)){e=e.substring(s.raw.length),n.push(s);continue}if(s=this.tokenizer.def(e)){e=e.substring(s.raw.length),i=n[n.length-1],i&&(i.type==="paragraph"||i.type==="text")?(i.raw+=`
`+s.raw,i.text+=`
`+s.raw,this.inlineQueue[this.inlineQueue.length-1].src=i.text):this.tokens.links[s.tag]||(this.tokens.links[s.tag]={href:s.href,title:s.title});continue}if(s=this.tokenizer.table(e)){e=e.substring(s.raw.length),n.push(s);continue}if(s=this.tokenizer.lheading(e)){e=e.substring(s.raw.length),n.push(s);continue}if(r=e,this.options.extensions&&this.options.extensions.startBlock){let o=1/0;const a=e.slice(1);let c;this.options.extensions.startBlock.forEach(l=>{c=l.call({lexer:this},a),typeof c=="number"&&c>=0&&(o=Math.min(o,c))}),o<1/0&&o>=0&&(r=e.substring(0,o+1))}if(this.state.top&&(s=this.tokenizer.paragraph(r))){i=n[n.length-1],t&&(i==null?void 0:i.type)==="paragraph"?(i.raw+=`
`+s.raw,i.text+=`
`+s.text,this.inlineQueue.pop(),this.inlineQueue[this.inlineQueue.length-1].src=i.text):n.push(s),t=r.length!==e.length,e=e.substring(s.raw.length);continue}if(s=this.tokenizer.text(e)){e=e.substring(s.raw.length),i=n[n.length-1],i&&i.type==="text"?(i.raw+=`
`+s.raw,i.text+=`
`+s.text,this.inlineQueue.pop(),this.inlineQueue[this.inlineQueue.length-1].src=i.text):n.push(s);continue}if(e){const o="Infinite loop on byte: "+e.charCodeAt(0);if(this.options.silent){console.error(o);break}else throw new Error(o)}}return this.state.top=!0,n}inline(e,n=[]){return this.inlineQueue.push({src:e,tokens:n}),n}inlineTokens(e,n=[]){let t,s,i,r=e,o,a,c;if(this.tokens.links){const l=Object.keys(this.tokens.links);if(l.length>0)for(;(o=this.tokenizer.rules.inline.reflinkSearch.exec(r))!=null;)l.includes(o[0].slice(o[0].lastIndexOf("[")+1,-1))&&(r=r.slice(0,o.index)+"["+"a".repeat(o[0].length-2)+"]"+r.slice(this.tokenizer.rules.inline.reflinkSearch.lastIndex))}for(;(o=this.tokenizer.rules.inline.blockSkip.exec(r))!=null;)r=r.slice(0,o.index)+"["+"a".repeat(o[0].length-2)+"]"+r.slice(this.tokenizer.rules.inline.blockSkip.lastIndex);for(;(o=this.tokenizer.rules.inline.anyPunctuation.exec(r))!=null;)r=r.slice(0,o.index)+"++"+r.slice(this.tokenizer.rules.inline.anyPunctuation.lastIndex);for(;e;)if(a||(c=""),a=!1,!(this.options.extensions&&this.options.extensions.inline&&this.options.extensions.inline.some(l=>(t=l.call({lexer:this},e,n))?(e=e.substring(t.raw.length),n.push(t),!0):!1))){if(t=this.tokenizer.escape(e)){e=e.substring(t.raw.length),n.push(t);continue}if(t=this.tokenizer.tag(e)){e=e.substring(t.raw.length),s=n[n.length-1],s&&t.type==="text"&&s.type==="text"?(s.raw+=t.raw,s.text+=t.text):n.push(t);continue}if(t=this.tokenizer.link(e)){e=e.substring(t.raw.length),n.push(t);continue}if(t=this.tokenizer.reflink(e,this.tokens.links)){e=e.substring(t.raw.length),s=n[n.length-1],s&&t.type==="text"&&s.type==="text"?(s.raw+=t.raw,s.text+=t.text):n.push(t);continue}if(t=this.tokenizer.emStrong(e,r,c)){e=e.substring(t.raw.length),n.push(t);continue}if(t=this.tokenizer.codespan(e)){e=e.substring(t.raw.length),n.push(t);continue}if(t=this.tokenizer.br(e)){e=e.substring(t.raw.length),n.push(t);continue}if(t=this.tokenizer.del(e)){e=e.substring(t.raw.length),n.push(t);continue}if(t=this.tokenizer.autolink(e)){e=e.substring(t.raw.length),n.push(t);continue}if(!this.state.inLink&&(t=this.tokenizer.url(e))){e=e.substring(t.raw.length),n.push(t);continue}if(i=e,this.options.extensions&&this.options.extensions.startInline){let l=1/0;const p=e.slice(1);let f;this.options.extensions.startInline.forEach(v=>{f=v.call({lexer:this},p),typeof f=="number"&&f>=0&&(l=Math.min(l,f))}),l<1/0&&l>=0&&(i=e.substring(0,l+1))}if(t=this.tokenizer.inlineText(i)){e=e.substring(t.raw.length),t.raw.slice(-1)!=="_"&&(c=t.raw.slice(-1)),a=!0,s=n[n.length-1],s&&s.type==="text"?(s.raw+=t.raw,s.text+=t.text):n.push(t);continue}if(e){const l="Infinite loop on byte: "+e.charCodeAt(0);if(this.options.silent){console.error(l);break}else throw new Error(l)}}return n}}class j{constructor(e){h(this,"options");h(this,"parser");this.options=e||C}space(e){return""}code({text:e,lang:n,escaped:t}){var r;const s=(r=(n||"").match(/^\S*/))==null?void 0:r[0],i=e.replace(/\n$/,"")+`
`;return s?'<pre><code class="language-'+b(s)+'">'+(t?i:b(i,!0))+`</code></pre>
`:"<pre><code>"+(t?i:b(i,!0))+`</code></pre>
`}blockquote({tokens:e}){return`<blockquote>
${this.parser.parse(e)}</blockquote>
`}html({text:e}){return e}heading({tokens:e,depth:n}){return`<h${n}>${this.parser.parseInline(e)}</h${n}>
`}hr(e){return`<hr>
`}list(e){const n=e.ordered,t=e.start;let s="";for(let o=0;o<e.items.length;o++){const a=e.items[o];s+=this.listitem(a)}const i=n?"ol":"ul",r=n&&t!==1?' start="'+t+'"':"";return"<"+i+r+`>
`+s+"</"+i+`>
`}listitem(e){let n="";if(e.task){const t=this.checkbox({checked:!!e.checked});e.loose?e.tokens.length>0&&e.tokens[0].type==="paragraph"?(e.tokens[0].text=t+" "+e.tokens[0].text,e.tokens[0].tokens&&e.tokens[0].tokens.length>0&&e.tokens[0].tokens[0].type==="text"&&(e.tokens[0].tokens[0].text=t+" "+e.tokens[0].tokens[0].text)):e.tokens.unshift({type:"text",raw:t+" ",text:t+" "}):n+=t+" "}return n+=this.parser.parse(e.tokens,!!e.loose),`<li>${n}</li>
`}checkbox({checked:e}){return"<input "+(e?'checked="" ':"")+'disabled="" type="checkbox">'}paragraph({tokens:e}){return`<p>${this.parser.parseInline(e)}</p>
`}table(e){let n="",t="";for(let i=0;i<e.header.length;i++)t+=this.tablecell(e.header[i]);n+=this.tablerow({text:t});let s="";for(let i=0;i<e.rows.length;i++){const r=e.rows[i];t="";for(let o=0;o<r.length;o++)t+=this.tablecell(r[o]);s+=this.tablerow({text:t})}return s&&(s=`<tbody>${s}</tbody>`),`<table>
<thead>
`+n+`</thead>
`+s+`</table>
`}tablerow({text:e}){return`<tr>
${e}</tr>
`}tablecell(e){const n=this.parser.parseInline(e.tokens),t=e.header?"th":"td";return(e.align?`<${t} align="${e.align}">`:`<${t}>`)+n+`</${t}>
`}strong({tokens:e}){return`<strong>${this.parser.parseInline(e)}</strong>`}em({tokens:e}){return`<em>${this.parser.parseInline(e)}</em>`}codespan({text:e}){return`<code>${e}</code>`}br(e){return"<br>"}del({tokens:e}){return`<del>${this.parser.parseInline(e)}</del>`}link({href:e,title:n,tokens:t}){const s=this.parser.parseInline(t),i=Y(e);if(i===null)return s;e=i;let r='<a href="'+e+'"';return n&&(r+=' title="'+n+'"'),r+=">"+s+"</a>",r}image({href:e,title:n,text:t}){const s=Y(e);if(s===null)return t;e=s;let i=`<img src="${e}" alt="${t}"`;return n&&(i+=` title="${n}"`),i+=">",i}text(e){return"tokens"in e&&e.tokens?this.parser.parseInline(e.tokens):e.text}}class Q{strong({text:e}){return e}em({text:e}){return e}codespan({text:e}){return e}del({text:e}){return e}html({text:e}){return e}text({text:e}){return e}link({text:e}){return""+e}image({text:e}){return""+e}br(){return""}}class k{constructor(e){h(this,"options");h(this,"renderer");h(this,"textRenderer");this.options=e||C,this.options.renderer=this.options.renderer||new j,this.renderer=this.options.renderer,this.renderer.options=this.options,this.renderer.parser=this,this.textRenderer=new Q}static parse(e,n){return new k(n).parse(e)}static parseInline(e,n){return new k(n).parseInline(e)}parse(e,n=!0){let t="";for(let s=0;s<e.length;s++){const i=e[s];if(this.options.extensions&&this.options.extensions.renderers&&this.options.extensions.renderers[i.type]){const o=i,a=this.options.extensions.renderers[o.type].call({parser:this},o);if(a!==!1||!["space","hr","heading","code","table","blockquote","list","html","paragraph","text"].includes(o.type)){t+=a||"";continue}}const r=i;switch(r.type){case"space":{t+=this.renderer.space(r);continue}case"hr":{t+=this.renderer.hr(r);continue}case"heading":{t+=this.renderer.heading(r);continue}case"code":{t+=this.renderer.code(r);continue}case"table":{t+=this.renderer.table(r);continue}case"blockquote":{t+=this.renderer.blockquote(r);continue}case"list":{t+=this.renderer.list(r);continue}case"html":{t+=this.renderer.html(r);continue}case"paragraph":{t+=this.renderer.paragraph(r);continue}case"text":{let o=r,a=this.renderer.text(o);for(;s+1<e.length&&e[s+1].type==="text";)o=e[++s],a+=`
`+this.renderer.text(o);n?t+=this.renderer.paragraph({type:"paragraph",raw:a,text:a,tokens:[{type:"text",raw:a,text:a}]}):t+=a;continue}default:{const o='Token with "'+r.type+'" type was not found.';if(this.options.silent)return console.error(o),"";throw new Error(o)}}}return t}parseInline(e,n){n=n||this.renderer;let t="";for(let s=0;s<e.length;s++){const i=e[s];if(this.options.extensions&&this.options.extensions.renderers&&this.options.extensions.renderers[i.type]){const o=this.options.extensions.renderers[i.type].call({parser:this},i);if(o!==!1||!["escape","html","link","image","strong","em","codespan","br","del","text"].includes(i.type)){t+=o||"";continue}}const r=i;switch(r.type){case"escape":{t+=n.text(r);break}case"html":{t+=n.html(r);break}case"link":{t+=n.link(r);break}case"image":{t+=n.image(r);break}case"strong":{t+=n.strong(r);break}case"em":{t+=n.em(r);break}case"codespan":{t+=n.codespan(r);break}case"br":{t+=n.br(r);break}case"del":{t+=n.del(r);break}case"text":{t+=n.text(r);break}default:{const o='Token with "'+r.type+'" type was not found.';if(this.options.silent)return console.error(o),"";throw new Error(o)}}}return t}}class T{constructor(e){h(this,"options");h(this,"block");this.options=e||C}preprocess(e){return e}postprocess(e){return e}processAllTokens(e){return e}provideLexer(){return this.block?E.lex:E.lexInline}provideParser(){return this.block?k.parse:k.parseInline}}h(T,"passThroughHooks",new Set(["preprocess","postprocess","processAllTokens"]));class Ke{constructor(...e){h(this,"defaults",U());h(this,"options",this.setOptions);h(this,"parse",this.parseMarkdown(!0));h(this,"parseInline",this.parseMarkdown(!1));h(this,"Parser",k);h(this,"Renderer",j);h(this,"TextRenderer",Q);h(this,"Lexer",E);h(this,"Tokenizer",_);h(this,"Hooks",T);this.use(...e)}walkTokens(e,n){var s,i;let t=[];for(const r of e)switch(t=t.concat(n.call(this,r)),r.type){case"table":{const o=r;for(const a of o.header)t=t.concat(this.walkTokens(a.tokens,n));for(const a of o.rows)for(const c of a)t=t.concat(this.walkTokens(c.tokens,n));break}case"list":{const o=r;t=t.concat(this.walkTokens(o.items,n));break}default:{const o=r;(i=(s=this.defaults.extensions)==null?void 0:s.childTokens)!=null&&i[o.type]?this.defaults.extensions.childTokens[o.type].forEach(a=>{const c=o[a].flat(1/0);t=t.concat(this.walkTokens(c,n))}):o.tokens&&(t=t.concat(this.walkTokens(o.tokens,n)))}}return t}use(...e){const n=this.defaults.extensions||{renderers:{},childTokens:{}};return e.forEach(t=>{const s={...t};if(s.async=this.defaults.async||s.async||!1,t.extensions&&(t.extensions.forEach(i=>{if(!i.name)throw new Error("extension name required");if("renderer"in i){const r=n.renderers[i.name];r?n.renderers[i.name]=function(...o){let a=i.renderer.apply(this,o);return a===!1&&(a=r.apply(this,o)),a}:n.renderers[i.name]=i.renderer}if("tokenizer"in i){if(!i.level||i.level!=="block"&&i.level!=="inline")throw new Error("extension level must be 'block' or 'inline'");const r=n[i.level];r?r.unshift(i.tokenizer):n[i.level]=[i.tokenizer],i.start&&(i.level==="block"?n.startBlock?n.startBlock.push(i.start):n.startBlock=[i.start]:i.level==="inline"&&(n.startInline?n.startInline.push(i.start):n.startInline=[i.start]))}"childTokens"in i&&i.childTokens&&(n.childTokens[i.name]=i.childTokens)}),s.extensions=n),t.renderer){const i=this.defaults.renderer||new j(this.defaults);for(const r in t.renderer){if(!(r in i))throw new Error(`renderer '${r}' does not exist`);if(["options","parser"].includes(r))continue;const o=r,a=t.renderer[o],c=i[o];i[o]=(...l)=>{let p=a.apply(i,l);return p===!1&&(p=c.apply(i,l)),p||""}}s.renderer=i}if(t.tokenizer){const i=this.defaults.tokenizer||new _(this.defaults);for(const r in t.tokenizer){if(!(r in i))throw new Error(`tokenizer '${r}' does not exist`);if(["options","rules","lexer"].includes(r))continue;const o=r,a=t.tokenizer[o],c=i[o];i[o]=(...l)=>{let p=a.apply(i,l);return p===!1&&(p=c.apply(i,l)),p}}s.tokenizer=i}if(t.hooks){const i=this.defaults.hooks||new T;for(const r in t.hooks){if(!(r in i))throw new Error(`hook '${r}' does not exist`);if(["options","block"].includes(r))continue;const o=r,a=t.hooks[o],c=i[o];T.passThroughHooks.has(r)?i[o]=l=>{if(this.defaults.async)return Promise.resolve(a.call(i,l)).then(f=>c.call(i,f));const p=a.call(i,l);return c.call(i,p)}:i[o]=(...l)=>{let p=a.apply(i,l);return p===!1&&(p=c.apply(i,l)),p}}s.hooks=i}if(t.walkTokens){const i=this.defaults.walkTokens,r=t.walkTokens;s.walkTokens=function(o){let a=[];return a.push(r.call(this,o)),i&&(a=a.concat(i.call(this,o))),a}}this.defaults={...this.defaults,...s}}),this}setOptions(e){return this.defaults={...this.defaults,...e},this}lexer(e,n){return E.lex(e,n??this.defaults)}parser(e,n){return k.parse(e,n??this.defaults)}parseMarkdown(e){return(t,s)=>{const i={...s},r={...this.defaults,...i},o=this.onError(!!r.silent,!!r.async);if(this.defaults.async===!0&&i.async===!1)return o(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));if(typeof t>"u"||t===null)return o(new Error("marked(): input parameter is undefined or null"));if(typeof t!="string")return o(new Error("marked(): input parameter is of type "+Object.prototype.toString.call(t)+", string expected"));r.hooks&&(r.hooks.options=r,r.hooks.block=e);const a=r.hooks?r.hooks.provideLexer():e?E.lex:E.lexInline,c=r.hooks?r.hooks.provideParser():e?k.parse:k.parseInline;if(r.async)return Promise.resolve(r.hooks?r.hooks.preprocess(t):t).then(l=>a(l,r)).then(l=>r.hooks?r.hooks.processAllTokens(l):l).then(l=>r.walkTokens?Promise.all(this.walkTokens(l,r.walkTokens)).then(()=>l):l).then(l=>c(l,r)).then(l=>r.hooks?r.hooks.postprocess(l):l).catch(o);try{r.hooks&&(t=r.hooks.preprocess(t));let l=a(t,r);r.hooks&&(l=r.hooks.processAllTokens(l)),r.walkTokens&&this.walkTokens(l,r.walkTokens);let p=c(l,r);return r.hooks&&(p=r.hooks.postprocess(p)),p}catch(l){return o(l)}}}onError(e,n){return t=>{if(t.message+=`
Please report this to https://github.com/markedjs/marked.`,e){const s="<p>An error occurred:</p><pre>"+b(t.message+"",!0)+"</pre>";return n?Promise.resolve(s):s}if(n)return Promise.reject(t);throw t}}}const w=new Ke;function d(u,e){return w.parse(u,e)}d.options=d.setOptions=function(u){return w.setOptions(u),d.defaults=w.defaults,ie(d.defaults),d};d.getDefaults=U;d.defaults=C;d.use=function(...u){return w.use(...u),d.defaults=w.defaults,ie(d.defaults),d};d.walkTokens=function(u,e){return w.walkTokens(u,e)};d.parseInline=w.parseInline;d.Parser=k;d.parser=k.parse;d.Renderer=j;d.TextRenderer=Q;d.Lexer=E;d.lexer=E.lex;d.Tokenizer=_;d.Hooks=T;d.parse=d;d.options;d.setOptions;d.use;d.walkTokens;d.parseInline;k.parse;E.lex;const Xe=`---
titre: "Conditions générales d'utilisation d'Elite Emploi"
reference: "AE-EMP-01"
version: "1.0, octobre 2026"
categorie: "Juridique et conformité"
type: "texte"
en_ligne: "/recrutement/cgu"
---

Date d'entrée en vigueur : 17 octobre 2026.

## Article 1. Présentation et objet

Elite Emploi est une plateforme de recrutement accessible à l'adresse https://www.agence-elite.fr/recrutement, éditée par Agence Elite, enseigne commerciale exploitée par {{AE_SOCIETE}}, {{AE_FORME}}, RCCM {{AE_RCCM}}, dont le siège social est situé {{AE_SIEGE}} (bureaux : 10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire) (ci-après « Agence Elite »).

Elite Emploi met en relation des candidats à la recherche d'un emploi et des entreprises qui recrutent, en République du Congo et en France. Son fonctionnement est le suivant :

1. les entreprises validées par Agence Elite publient des offres d'emploi, vérifiées avant leur mise en ligne ;
2. les candidats créent un compte, déposent leur CV, postulent aux offres et passent des tests de compétences ;
3. Agence Elite étudie les candidatures, appelle les candidats et sélectionne les profils qualifiés ;
4. Agence Elite transmet ces profils qualifiés aux entreprises, qui décident de la suite à donner.

Les entreprises ne voient jamais les candidatures brutes : elles reçoivent uniquement les profils qu'Agence Elite leur transmet.

Les présentes conditions générales d'utilisation (ci-après les « CGU ») fixent les règles d'utilisation de la plateforme par tous ses utilisateurs, candidats et entreprises. Les entreprises sont également soumises aux conditions recruteurs (/recrutement/conditions-recruteurs). Les tests sont régis par le règlement des tests (/recrutement/reglement-tests).

## Article 2. Acceptation des CGU

La création d'un compte implique l'acceptation des présentes CGU, de la politique de confidentialité d'Elite Emploi (/recrutement/confidentialite) et de la charte de non-discrimination (/recrutement/non-discrimination). Si vous n'acceptez pas ces documents, vous ne devez pas utiliser la plateforme.

## Article 3. Définitions

- **Candidat** : personne physique qui crée un compte pour rechercher un emploi.
- **Entreprise** : personne morale ou entrepreneur individuel qui crée un compte pour recruter.
- **Utilisateur** : tout candidat ou entreprise inscrit sur la plateforme.
- **Offre** : annonce d'emploi publiée par une entreprise après vérification par Agence Elite.
- **Candidature** : réponse d'un candidat à une offre.
- **Profil qualifié** : profil d'un candidat sélectionné par Agence Elite après tri, entretien téléphonique et, le cas échéant, tests, puis transmis à une entreprise.
- **Tests** : tests de compétences chronométrés proposés sur la plateforme.

## Article 4. Accès à la plateforme

La consultation des offres est libre. La candidature, le dépôt de CV, le passage des tests et la publication d'offres nécessitent un compte.

L'utilisation de la plateforme est **gratuite pour les candidats**. La publication d'offres est gratuite pour les entreprises ; la réception des profils qualifiés est payante selon les conditions recruteurs.

Agence Elite s'efforce de rendre la plateforme accessible en permanence, mais ne garantit pas une disponibilité sans interruption. Elle peut suspendre l'accès pour maintenance, mise à jour ou raison de sécurité.

## Article 5. Comptes utilisateurs

### 5.1 Création du compte

Pour créer un compte, vous devez :

- être une personne physique âgée d'au moins 16 ans pour un compte candidat, dans le respect de la réglementation du travail applicable ;
- disposer de la capacité de représenter l'entreprise pour un compte entreprise ;
- fournir des informations exactes, complètes et à jour.

Un candidat ne peut détenir qu'un seul compte.

### 5.2 Validation des entreprises

Le compte entreprise doit être validé par Agence Elite avant toute publication d'offre. Agence Elite peut demander tout justificatif de l'existence et de l'activité de l'entreprise et refuser une inscription, notamment si l'entreprise ne peut être identifiée ou si l'activité paraît illicite ou contraire à la charte de non-discrimination.

### 5.3 Sécurité du compte

Vous êtes responsable de la confidentialité de votre mot de passe et de toutes les actions effectuées depuis votre compte. Votre mot de passe est stocké sous forme chiffrée. En cas d'utilisation non autorisée de votre compte, prévenez immédiatement Agence Elite à contact@agence-elite.fr.

### 5.4 Suppression du compte

Vous pouvez supprimer votre compte à tout moment depuis votre espace ou en écrivant à contact@agence-elite.fr. Les conséquences de la suppression sur vos données sont décrites dans la politique de confidentialité d'Elite Emploi.

## Article 6. Contenus publiés par les utilisateurs

### 6.1 Contenus des candidats

Le candidat peut déposer un CV au format PDF ou Word, d'une taille maximale de 5 Mo, compléter son profil (téléphone, ville, pays) et joindre un message de motivation à ses candidatures. Le CV est conservé dans un espace de stockage privé, accessible uniquement au candidat et à Agence Elite, puis aux entreprises auxquelles Agence Elite transmet son profil.

Le candidat garantit que son CV et ses informations sont sincères et exacts : diplômes, expériences, compétences et références. Toute fausse déclaration peut entraîner la suppression du compte.

### 6.2 Contenus des entreprises

L'entreprise garantit que ses offres correspondent à des postes réels et disponibles, qu'elles décrivent fidèlement le poste, le lieu et les conditions de travail, et qu'elles respectent la loi et la charte de non-discrimination.

Chaque offre est vérifiée par Agence Elite avant publication. Agence Elite peut demander des précisions, modifier la présentation d'une offre avec l'accord de l'entreprise, refuser ou retirer une offre non conforme.

### 6.3 Contenus interdits

Il est interdit de publier tout contenu :

- faux, trompeur ou usurpant l'identité d'autrui ;
- discriminatoire, injurieux, diffamatoire, menaçant, violent ou à caractère sexuel ;
- contraire à la loi ou à l'ordre public ;
- portant atteinte aux droits de tiers, notamment au droit d'auteur ou à la vie privée ;
- contenant un virus ou un code malveillant ;
- publicitaire sans rapport avec le recrutement.

### 6.4 Droits d'utilisation

En déposant un contenu, vous autorisez Agence Elite à le stocker, à le reproduire et à le transmettre dans la mesure nécessaire au fonctionnement de la plateforme : traitement de vos candidatures et transmission de votre profil aux entreprises pour les candidats, publication et diffusion de vos offres pour les entreprises. Vous restez propriétaire de vos contenus.

## Article 7. Candidatures et transmission des profils

Le candidat postule aux offres de son choix. Chaque candidature reçoit un score sur 100 calculé automatiquement à partir des résultats aux tests, de la complétude du profil et du message de motivation, selon les règles décrites dans le règlement des tests.

Ce score aide Agence Elite à trier les candidatures, mais **la décision reste humaine** : Agence Elite étudie chaque candidature et s'entretient par téléphone avec les candidats présélectionnés avant toute transmission.

En postulant à une offre, le candidat accepte qu'Agence Elite transmette, si elle le juge qualifié, son profil à l'entreprise qui a publié l'offre. Le profil transmis comprend ses coordonnées, son CV, les résultats de ses tests et l'avis d'Agence Elite. Les notes internes d'Agence Elite ne sont pas visibles par le candidat.

Agence Elite informe le candidat de l'évolution de sa candidature dans la mesure du possible. Elle n'est pas tenue de motiver un refus.

## Article 8. Tests de compétences

Les tests sont chronométrés et notés par le serveur. Ils sont régis par le règlement des tests (/recrutement/reglement-tests), que le candidat accepte en commençant un test. En résumé :

- chaque test comprend 10 questions ;
- un test est réussi à partir de 60 % de bonnes réponses ;
- un test ne peut être repassé qu'au bout de 30 jours ;
- toute tricherie ou aide extérieure est interdite.

## Article 9. Comportements interdits

Il est interdit à tout utilisateur :

- de créer plusieurs comptes candidats ou un compte au nom d'un tiers sans son autorisation ;
- de tricher aux tests, de s'y faire aider, de diffuser ou de collecter les questions et réponses ;
- de publier une fausse offre, une offre pour un poste inexistant ou une offre demandant un paiement au candidat ;
- de demander à un candidat de l'argent, des frais de dossier ou une contrepartie quelconque en échange d'un emploi ou d'un entretien ;
- de discriminer un candidat pour un motif interdit par la charte de non-discrimination ;
- d'extraire, de copier ou de collecter de manière automatisée les données de la plateforme (robots, aspiration) ;
- de tenter d'accéder aux données d'autres utilisateurs ou aux parties non publiques de la plateforme, ou de perturber son fonctionnement ;
- de contourner Agence Elite pour entrer en contact avec des candidats ou des entreprises en vue d'éviter le paiement des services ;
- d'utiliser les coordonnées obtenues sur la plateforme à d'autres fins que le recrutement concerné ;
- de harceler, menacer ou insulter un autre utilisateur ou un membre de l'équipe d'Agence Elite.

Si vous êtes témoin d'un comportement interdit, notamment si l'on vous demande de l'argent pour un emploi, signalez-le à contact@agence-elite.fr. **Agence Elite ne demande jamais d'argent aux candidats.**

## Article 10. Suspension et suppression de compte

En cas de manquement aux présentes CGU, Agence Elite peut, selon la gravité :

- adresser un avertissement ;
- retirer un contenu ou une offre ;
- annuler un résultat de test ;
- suspendre temporairement le compte ;
- supprimer définitivement le compte.

Agence Elite informe l'utilisateur de la mesure et de son motif par e-mail, sauf si cette information risque de compromettre une enquête ou si la loi l'interdit. En cas de manquement grave (fraude, fausse offre, demande d'argent, discrimination, atteinte à la sécurité), la suppression peut être immédiate. L'utilisateur peut contester la mesure en écrivant à contact@agence-elite.fr.

Les sommes dues par une entreprise restent exigibles en cas de suspension ou de suppression de son compte.

## Article 11. Responsabilité

### 11.1 Limites du rôle d'Agence Elite

Agence Elite intervient comme intermédiaire de recrutement. Elle n'est pas l'employeur des candidats, sauf lorsqu'elle publie ses propres offres.

**Agence Elite ne garantit pas l'embauche.** Elle ne garantit pas qu'un candidat sera retenu, ni qu'une entreprise trouvera le candidat recherché. La décision de recruter appartient uniquement à l'entreprise, et la décision d'accepter un poste appartient uniquement au candidat.

Agence Elite vérifie les entreprises et les offres avant publication et étudie les candidats avant transmission, mais ne peut garantir l'exactitude de toutes les informations fournies par les utilisateurs. Elle n'est pas partie au contrat de travail conclu entre l'entreprise et le candidat et n'est pas responsable de son exécution.

### 11.2 Responsabilité des utilisateurs

Chaque utilisateur est responsable des informations et contenus qu'il publie et de l'usage qu'il fait de la plateforme. Il garantit Agence Elite contre toute réclamation de tiers résultant d'un manquement aux présentes CGU.

### 11.3 Disponibilité

Agence Elite n'est pas responsable des interruptions de la plateforme, des pertes de données dues à un incident chez un prestataire technique, ni des dommages indirects. Nous recommandons aux candidats de conserver une copie de leur CV.

## Article 12. Données personnelles

Les données personnelles des utilisateurs sont traitées conformément à la politique de confidentialité d'Elite Emploi (/recrutement/confidentialite), à la loi n° 29-2019 du 10 octobre 2019 portant protection des données à caractère personnel et, pour les utilisateurs situés en France, au RGPD.

## Article 13. Propriété intellectuelle

La plateforme, sa structure, ses textes, ses logos, ses tests (questions, réponses, barèmes) et son logiciel sont la propriété d'Agence Elite. Toute reproduction ou diffusion, totale ou partielle, sans autorisation écrite est interdite. Les questions des tests sont confidentielles.

## Article 14. Modifications des CGU

Agence Elite peut modifier les présentes CGU pour tenir compte de l'évolution de la plateforme ou de la réglementation. Les utilisateurs inscrits sont informés de toute modification importante par e-mail ou par un message sur la plateforme au moins 15 jours avant son entrée en vigueur, sauf modification imposée par la loi. La poursuite de l'utilisation de la plateforme après cette date vaut acceptation des nouvelles CGU. Si vous n'acceptez pas les modifications, vous pouvez supprimer votre compte.

## Article 15. Droit applicable et litiges

Les présentes CGU sont soumises au droit de la République du Congo. En cas de différend, les parties recherchent d'abord une solution amiable en écrivant à contact@agence-elite.fr. À défaut d'accord dans un délai de 30 jours, le litige est porté devant le tribunal de commerce de Pointe-Noire, sous réserve des règles impératives protégeant les consommateurs et les personnes résidant en France.

## Article 16. Contact

Agence Elite, Elite Emploi
10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire, République du Congo
E-mail : contact@agence-elite.fr
Téléphones : +242 05 522 29 68 (également WhatsApp) et +242 06 808 38 09
`,Ye=`---
titre: "Politique de confidentialité d'Elite Emploi"
reference: "AE-EMP-02"
version: "1.0, octobre 2026"
categorie: "Juridique et conformité"
type: "texte"
en_ligne: "/recrutement/confidentialite"
---

Date d'entrée en vigueur : 17 octobre 2026.

Elite Emploi est la plateforme de recrutement d'Agence Elite, accessible à l'adresse https://www.agence-elite.fr/recrutement, pour la République du Congo et la France. Une candidature contient des informations personnelles importantes. La présente politique explique, de façon claire, quelles données nous traitons, pourquoi, qui y a accès, combien de temps nous les gardons et comment exercer vos droits.

Elle s'applique aux candidats, aux entreprises qui recrutent et à leurs représentants.

## 1. Responsable du traitement

Agence Elite, enseigne commerciale exploitée par {{AE_SOCIETE}}, {{AE_FORME}}, RCCM {{AE_RCCM}}, NIU {{AE_NIU}}
10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire, République du Congo
E-mail : contact@agence-elite.fr
Téléphones : +242 05 522 29 68 et +242 06 808 38 09
Représentée par {{AE_REPRESENTANT}}, {{AE_FONCTION}}.

Lorsqu'une entreprise reçoit un profil transmis par Agence Elite, elle devient à son tour responsable du traitement des données qu'elle a reçues, pour son propre recrutement (voir section 6).

## 2. Cadre juridique

Nous traitons vos données conformément à la loi n° 29-2019 du 10 octobre 2019 portant protection des données à caractère personnel en République du Congo.

Pour les candidats, entreprises et représentants situés en France ou dans l'Union européenne, nous appliquons également le règlement (UE) 2016/679, dit « RGPD », et la loi française Informatique et Libertés.

## 3. Données des candidats

### 3.1 Données que vous nous fournissez

| Catégorie | Exemples |
|---|---|
| Identité | Nom, prénom |
| Coordonnées | Adresse e-mail, numéro de téléphone, ville, pays |
| Compte | Identifiant, mot de passe (stocké sous forme chiffrée), date d'inscription |
| CV | Fichier PDF ou Word de 5 Mo au plus, et les informations qu'il contient (formation, expériences, compétences, langues) |
| Candidatures | Offres auxquelles vous postulez, date, message de motivation |

### 3.2 Données produites par la plateforme et par Agence Elite

| Catégorie | Contenu | Visible par vous |
|---|---|---|
| Résultats de tests | Tests passés, réponses, note calculée par le serveur, réussite ou échec, durée, date | Oui, vos notes et résultats |
| Score de candidature | Score sur 100 calculé pour chaque candidature et niveau correspondant | Selon l'affichage de votre espace |
| Suivi de candidature | Statut (reçue, en étude, présélectionnée, transmise, non retenue) | Oui |
| Notes internes d'Agence Elite | Observations des recruteurs d'Agence Elite, compte rendu de l'entretien téléphonique, avis sur votre profil | **Non** |
| Données techniques | Date de dernière connexion, journaux de sécurité | Non |

Les notes internes sont rédigées de manière objective et professionnelle, en lien avec le poste. Elles ne contiennent aucune appréciation fondée sur un critère discriminatoire. Vous pouvez en demander communication en exerçant votre droit d'accès (section 10), dans les limites prévues par la loi.

### 3.3 Le score de candidature

Chaque candidature reçoit un score sur 100 :

- 70 points pour la moyenne de vos meilleurs résultats aux tests demandés par l'offre (un test non passé compte 0 ; si l'offre ne demande aucun test, la moyenne de tous les tests que vous avez passés est utilisée) ;
- 20 points pour un profil complet : CV (10 points), téléphone (5 points), ville et pays (5 points) ;
- 10 points pour un message de motivation d'au moins 50 caractères.

Ce score aide Agence Elite à trier les candidatures. **Il ne décide jamais seul** : aucune candidature n'est transmise ni définitivement écartée sans examen par un membre de l'équipe d'Agence Elite, et les candidats présélectionnés font l'objet d'un entretien téléphonique. Vous pouvez demander des explications sur le traitement de votre candidature et présenter vos observations.

### 3.4 Données que nous ne demandons pas

Nous ne demandons jamais votre religion, votre origine ethnique, vos opinions politiques ou syndicales, votre état de santé, votre situation familiale ou votre orientation sexuelle. Nous vous recommandons de ne pas faire figurer ces informations, ni votre photo si vous ne le souhaitez pas, dans votre CV. Nous ne les utilisons pas pour la sélection.

## 4. Données des entreprises

Pour les entreprises et leurs représentants, nous traitons :

- les informations sur l'entreprise : raison sociale, forme, numéros d'immatriculation, adresse, secteur, pays, justificatifs fournis lors de la validation ;
- les données des représentants : nom, prénom, fonction, e-mail, téléphone, identifiants de connexion (mot de passe chiffré) ;
- les offres publiées et leur historique de vérification ;
- les profils reçus, la décision de l'entreprise sur chaque profil et les échanges avec Agence Elite ;
- les données de facturation et de paiement : factures, montants, mode de paiement (Mobile Money, virement ou espèces), statut.

## 5. Finalités et bases légales

| Finalité | Base légale |
|---|---|
| Créer et gérer votre compte candidat | Votre consentement, donné lors de l'inscription, et l'exécution des conditions d'utilisation que vous acceptez |
| Recevoir et étudier vos candidatures, calculer le score, organiser les tests | Exécution du contrat (conditions d'utilisation) et votre consentement donné à l'inscription |
| Vous appeler pour un entretien téléphonique | Exécution du contrat |
| Transmettre votre profil qualifié à l'entreprise qui a publié l'offre | Votre consentement, donné à l'inscription et confirmé par votre candidature à cette offre |
| Vous informer du suivi de vos candidatures | Exécution du contrat |
| Vous proposer d'autres offres correspondant à votre profil | Votre consentement, retirable à tout moment |
| Valider les entreprises, vérifier et publier les offres | Exécution du contrat (conditions recruteurs) et intérêt légitime à garantir des offres sérieuses |
| Facturer les entreprises et encaisser les paiements | Exécution du contrat et obligation légale (comptabilité) |
| Prévenir la fraude, la tricherie aux tests et les abus ; sécuriser la plateforme | Intérêt légitime |
| Établir des statistiques anonymes sur l'activité de la plateforme | Intérêt légitime |
| Répondre aux demandes des autorités | Obligation légale |

Vous pouvez retirer votre consentement à tout moment en supprimant votre compte ou en nous écrivant. Ce retrait n'affecte pas les traitements déjà effectués, notamment les profils déjà transmis.

## 6. Destinataires des données

### 6.1 Agence Elite

Vos données sont accessibles aux membres de l'équipe d'Agence Elite chargés du recrutement, de l'administration de la plateforme et de la facturation, chacun pour ce qui le concerne. Les règles d'accès de la plateforme empêchent chaque utilisateur de voir les données des autres.

### 6.2 Les entreprises

**Les entreprises n'ont pas accès aux candidatures brutes.** Une entreprise ne reçoit les données d'un candidat que lorsque Agence Elite lui transmet son profil, après tri, entretien téléphonique et, le cas échéant, tests, pour une offre à laquelle le candidat a postulé.

Le profil transmis comprend : vos coordonnées, votre CV, vos résultats aux tests et l'avis d'Agence Elite sur votre candidature.

Une fois le profil reçu, l'entreprise devient responsable des données pour son propre processus de recrutement. Elle s'engage, dans les conditions recruteurs, à les utiliser uniquement pour ce recrutement, à les protéger, à ne pas les revendre ni les diffuser, et à respecter la loi applicable.

### 6.3 Prestataires techniques

Nous faisons appel à des prestataires qui agissent uniquement sur nos instructions :

- Supabase, pour l'hébergement de la base de données et des CV, sur des serveurs situés à Londres (Royaume-Uni) ;
- Cloudflare, Inc., pour la diffusion et la sécurité du site ;
- notre messagerie électronique, pour l'envoi des notifications.

### 6.4 Autorités

Nous pouvons communiquer des données aux autorités administratives ou judiciaires lorsque la loi l'exige.

Nous ne vendons et ne louons jamais vos données.

## 7. Transferts hors de la République du Congo

Les données d'Elite Emploi sont hébergées à Londres (Royaume-Uni) et le site est diffusé par Cloudflare, société établie aux États-Unis. Par ailleurs, le profil d'un candidat peut être transmis à une entreprise située en République du Congo ou en France, selon l'offre à laquelle il a postulé.

Ces transferts sont nécessaires au service et sont encadrés conformément à la loi n° 29-2019 et, pour les personnes situées dans l'Union européenne, conformément au RGPD. Nous choisissons des prestataires reconnus et nous nous appuyons sur leurs garanties contractuelles de protection des données. Vous pouvez obtenir des informations sur ces garanties à contact@agence-elite.fr.

## 8. Durées de conservation

| Données | Durée de conservation |
|---|---|
| Compte candidat, CV, candidatures, résultats de tests, score, notes internes | Tant que votre compte est actif. Le compte et les données associées sont **supprimés après 24 mois sans connexion**. Nous vous prévenons par e-mail au moins 30 jours avant la suppression, et une simple connexion suffit à la reporter |
| Suppression du compte à votre demande | Données supprimées dans un délai de 30 jours, à l'exception des éléments que nous devons conserver pour respecter une obligation légale ou nous défendre en cas de litige, conservés de manière restreinte pendant la durée strictement nécessaire |
| CV et profil transmis à une entreprise | Conservés par l'entreprise **sous sa propre responsabilité**, selon ses règles et la loi applicable. La suppression de votre compte Elite Emploi n'entraîne pas automatiquement leur suppression chez l'entreprise. Pour cela, adressez-vous à l'entreprise ; nous pouvons vous indiquer à quelles entreprises votre profil a été transmis |
| Trace de la transmission d'un profil (date, entreprise, offre) | Durée nécessaire à la facturation, puis archivage avec les pièces comptables |
| Compte entreprise et représentants | Durée de la relation commerciale, puis 3 ans |
| Offres publiées | Durée de publication, puis 3 ans à des fins de suivi |
| Factures et pièces comptables | 10 ans à compter de la clôture de l'exercice |
| Journaux techniques de sécurité | 12 mois au maximum |

À l'expiration de ces durées, les données sont supprimées ou rendues anonymes.

## 9. Sécurité

Nous protégeons vos données par des mesures adaptées :

- connexion chiffrée (HTTPS) ;
- mots de passe stockés sous forme chiffrée ;
- CV conservés dans un espace de stockage privé, non accessible publiquement ;
- règles d'accès qui empêchent chaque utilisateur de voir les données des autres ;
- notes des tests calculées par le serveur, et non par votre navigateur ;
- accès aux données réservé aux personnes habilitées d'Agence Elite ;
- hébergement en Europe chez un prestataire reconnu, avec sauvegardes.

En cas de violation de données susceptible de présenter un risque pour vous, nous vous en informerons et préviendrons l'autorité compétente lorsque la loi l'exige.

## 10. Vos droits

Vous disposez des droits suivants :

- **accès** : obtenir la confirmation que nous traitons vos données et en recevoir une copie, y compris vos résultats de tests et, dans les limites légales, les notes vous concernant ;
- **rectification** : corriger ou compléter vos données, ce que vous pouvez faire en grande partie directement depuis votre espace ;
- **effacement** : demander la suppression de vos données ;
- **opposition** : vous opposer à certains traitements, notamment à la réception d'offres que vous n'avez pas demandées ;
- **limitation** : demander le gel temporaire de l'utilisation de vos données ;
- **portabilité** : recevoir les données que vous nous avez fournies dans un format courant ;
- **retrait du consentement** à tout moment ;
- **intervention humaine** : obtenir l'examen de votre candidature par une personne, présenter vos observations et contester une décision ;
- pour les personnes situées en France, définir des directives sur le sort de vos données après votre décès.

### Suppression de votre compte

Vous pouvez supprimer votre compte à tout moment depuis votre espace candidat ou entreprise, ou en nous écrivant à contact@agence-elite.fr. La suppression met fin à vos candidatures en cours.

### Comment exercer vos droits

Écrivez à **contact@agence-elite.fr** en précisant votre demande et l'adresse e-mail de votre compte, ou par courrier à Agence Elite, 10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire, République du Congo. Si nous avons un doute raisonnable sur votre identité, nous pourrons vous demander un justificatif.

Nous vous répondons **dans un délai d'un mois** à compter de la réception de votre demande. Ce délai peut être prolongé de deux mois si la demande est complexe ; nous vous en informerons alors dans le premier mois. L'exercice de vos droits est gratuit.

Si votre demande concerne un profil déjà transmis, nous vous indiquons l'entreprise concernée afin que vous puissiez exercer vos droits auprès d'elle, et nous lui transmettons votre demande.

### Réclamation

Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une réclamation :

- **en République du Congo**, auprès de l'autorité de protection des données à caractère personnel compétente en application de la loi n° 29-2019 ;
- **en France**, auprès de la Commission nationale de l'informatique et des libertés (CNIL), 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07, www.cnil.fr.

Nous vous invitons à nous contacter d'abord : nous ferons notre possible pour résoudre votre demande rapidement.

## 11. Mineurs

Elite Emploi s'adresse aux personnes âgées d'au moins 16 ans. Les candidats mineurs doivent disposer de l'accord de leurs parents ou représentants légaux et ne peuvent postuler qu'à des offres compatibles avec la réglementation du travail des mineurs.

## 12. Cookies

La plateforme utilise uniquement des cookies et du stockage local strictement nécessaires, notamment pour maintenir votre session de connexion. Voir la politique cookies : /cookies.

## 13. Modifications

Nous pouvons modifier la présente politique pour tenir compte de l'évolution de la plateforme ou de la réglementation. La version en vigueur est toujours disponible à l'adresse /recrutement/confidentialite. En cas de changement important, les utilisateurs inscrits sont informés par e-mail ou par un message sur la plateforme.

## 14. Contact

Agence Elite, Elite Emploi
E-mail : contact@agence-elite.fr
Téléphone ou WhatsApp : +242 05 522 29 68
Téléphone : +242 06 808 38 09
Courrier : 10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire, République du Congo
`,en=`---
titre: "Conditions recruteurs d'Elite Emploi"
reference: "AE-EMP-03"
version: "1.0, octobre 2026"
categorie: "Juridique et conformité"
type: "texte"
en_ligne: "/recrutement/conditions-recruteurs"
---

Date d'entrée en vigueur : 17 octobre 2026.

## Article 1. Objet

Les présentes conditions recruteurs définissent les règles applicables aux entreprises qui utilisent Elite Emploi, la plateforme de recrutement d'Agence Elite accessible à l'adresse https://www.agence-elite.fr/recrutement, pour publier des offres et recevoir des profils de candidats.

Elles complètent les conditions générales d'utilisation d'Elite Emploi (/recrutement/cgu), la politique de confidentialité d'Elite Emploi (/recrutement/confidentialite) et la charte de non-discrimination (/recrutement/non-discrimination), que l'entreprise accepte également. En cas de contradiction, un devis ou un contrat signé avec Agence Elite prévaut sur les présentes conditions.

Dans les présentes conditions, « Agence Elite » désigne Agence Elite, enseigne commerciale exploitée par {{AE_SOCIETE}}, {{AE_FORME}}, RCCM {{AE_RCCM}}, NIU {{AE_NIU}}, siège social {{AE_SIEGE}}, bureaux 10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire, République du Congo, et « l'Entreprise » désigne toute entreprise, organisation ou entrepreneur individuel titulaire d'un compte recruteur.

## Article 2. Principe du service

Elite Emploi n'est pas une simple base de CV. Agence Elite fait le travail de présélection à la place de l'Entreprise :

1. l'Entreprise publie gratuitement une offre, vérifiée par Agence Elite ;
2. les candidats postulent, déposent leur CV et passent les tests de compétences demandés ;
3. Agence Elite étudie les candidatures, appelle les candidats et retient les profils les plus adaptés ;
4. Agence Elite transmet à l'Entreprise les profils qualifiés ;
5. l'Entreprise décide de la suite à donner à chaque profil et paie chaque CV qualifié reçu.

L'Entreprise n'a pas accès aux candidatures brutes. Elle ne reçoit que les profils qu'Agence Elite lui transmet.

## Article 3. Validation de l'Entreprise

Avant de publier une offre, l'Entreprise doit créer un compte recruteur et être validée par Agence Elite.

Pour la validation, Agence Elite peut demander :

- la raison sociale, l'adresse, le secteur d'activité et le pays ;
- le numéro d'immatriculation (RCCM, NIU au Congo ; SIREN ou SIRET en France) ou tout justificatif d'existence ;
- l'identité et la fonction du représentant qui crée le compte, et la preuve qu'il est habilité à agir pour l'Entreprise ;
- toute information utile sur les postes à pourvoir.

Agence Elite peut refuser ou retirer la validation, sans avoir à se justifier au-delà de l'indication du motif général, notamment si l'Entreprise ne peut être identifiée, si son activité paraît illicite, si elle a déjà manqué aux présentes conditions ou si elle présente un risque pour les candidats.

L'Entreprise informe Agence Elite de tout changement concernant ses informations ou ses représentants.

## Article 4. Offres d'emploi

### 4.1 Publication gratuite

La publication d'offres est gratuite et illimitée, sauf abus.

### 4.2 Vérification des offres

Chaque offre est vérifiée par Agence Elite avant publication. L'Entreprise garantit que l'offre :

- correspond à un poste réel, disponible et situé en République du Congo ou en France ;
- décrit fidèlement les missions, le lieu, le type de contrat et, autant que possible, la rémunération ;
- ne comporte aucun critère discriminatoire et respecte la charte de non-discrimination ;
- ne demande au candidat aucun paiement, frais de dossier, formation payante ou achat ;
- respecte le Code du travail applicable.

Agence Elite peut demander des précisions, proposer des corrections, refuser une offre ou la retirer à tout moment si elle n'est plus conforme ou si le poste est pourvu.

### 4.3 Tests de compétences

L'Entreprise peut indiquer, parmi les tests proposés par la plateforme, ceux qu'elle souhaite voir passer par les candidats. Les résultats de ces tests comptent dans le score de candidature utilisé par Agence Elite pour le tri.

### 4.4 Mise à jour

L'Entreprise prévient Agence Elite dès qu'un poste est pourvu ou annulé, afin que l'offre soit retirée.

## Article 5. Définition du CV qualifié

Un **CV qualifié** est le profil d'un candidat qu'Agence Elite transmet à l'Entreprise pour une offre donnée, après :

1. **tri** des candidatures reçues, à l'aide notamment du score de candidature ;
2. **appel** du candidat par Agence Elite, pour vérifier son intérêt pour le poste, sa disponibilité et la cohérence de son parcours ;
3. **tests** de compétences, lorsque l'offre en demande.

Le profil transmis comprend : les coordonnées du candidat, son CV, ses résultats aux tests et l'avis d'Agence Elite.

Agence Elite décide seule des profils qu'elle transmet et de leur nombre. Elle s'efforce de transmettre des profils correspondant aux critères de l'offre, sans garantir un nombre minimal de profils ni l'aboutissement du recrutement.

## Article 6. Prix

L'Entreprise paie un prix pour **chaque CV qualifié reçu** :

| Pays de l'offre | Prix par CV qualifié reçu |
|---|---|
| République du Congo | 2 500 FCFA |
| France | 4 € |

Ce prix peut être modifié par un devis accepté par l'Entreprise, notamment pour un volume important ou un recrutement spécifique. Les taxes applicables sont ajoutées le cas échéant.

Le prix est dû pour chaque profil transmis, que l'Entreprise retienne ou non le candidat, car il rémunère le travail de présélection réalisé par Agence Elite. Un même candidat transmis pour la même offre n'est facturé qu'une fois.

Agence Elite peut modifier ses prix pour l'avenir. Les nouveaux prix sont affichés sur la plateforme et notifiés à l'Entreprise au moins 30 jours avant leur application ; ils ne s'appliquent pas aux profils déjà transmis.

## Article 7. Facturation et paiement

### 7.1 Facturation

Agence Elite émet une facture récapitulant les CV qualifiés transmis, avec pour chacun la date de transmission et l'offre concernée. La facture est émise à la fin de chaque mois au cours duquel des profils ont été transmis, ou à la fin de chaque recrutement si les parties en conviennent.

### 7.2 Délai de paiement

Les factures sont payables **dans un délai de 15 jours** à compter de leur date d'émission.

### 7.3 Moyens de paiement

Le paiement s'effectue par Mobile Money, par virement bancaire sur le compte indiqué sur la facture ({{AE_BANQUE}}) ou en espèces contre reçu. Les frais de transfert sont à la charge de l'Entreprise.

### 7.4 Retard de paiement

En cas de retard de paiement :

- des pénalités de retard sont dues de plein droit à compter du lendemain de l'échéance, au taux d'intérêt légal en vigueur majoré de cinq points ;
- pour les Entreprises situées en France, une indemnité forfaitaire pour frais de recouvrement de 40 euros est due, conformément à la réglementation française ;
- Agence Elite peut suspendre la transmission de nouveaux profils et la publication de nouvelles offres jusqu'au paiement complet, après un rappel resté sans effet pendant 8 jours.

### 7.5 Contestation

Si l'Entreprise estime qu'un profil transmis ne respecte manifestement pas un critère obligatoire indiqué dans l'offre (par exemple un diplôme ou une autorisation exigée par la loi pour exercer), elle peut le signaler par écrit à Agence Elite dans les 7 jours suivant sa réception, en précisant le critère en cause. Si la contestation est fondée, Agence Elite annule la facturation de ce profil ou le remplace par un autre profil. Passé ce délai, le profil est réputé accepté.

## Article 8. Décision de l'Entreprise sur chaque profil

La décision d'embaucher appartient **uniquement à l'Entreprise**. Pour chaque profil reçu, l'Entreprise indique sur la plateforme ou par écrit à Agence Elite, dans un délai de 15 jours, sa décision : entretien proposé, candidat retenu ou candidat non retenu.

Cette information permet à Agence Elite de tenir les candidats informés et d'améliorer la qualité des profils transmis. L'Entreprise informe également Agence Elite de toute embauche d'un candidat transmis.

L'Entreprise traite les candidats avec respect : elle les informe dans un délai raisonnable de la suite donnée à leur candidature et ne leur demande aucune somme d'argent.

## Article 9. Protection et confidentialité des données des candidats

### 9.1 Usage limité

Les données des candidats transmis (coordonnées, CV, résultats de tests, avis d'Agence Elite) sont confidentielles. L'Entreprise s'engage à les utiliser **uniquement pour le recrutement correspondant à l'offre** pour laquelle le profil lui a été transmis.

### 9.2 Interdiction de revendre ou de diffuser

Il est strictement interdit à l'Entreprise :

- de revendre, louer, céder ou échanger les données des candidats ;
- de les diffuser ou de les publier, de les communiquer à une autre entreprise, même du même groupe, sans l'accord écrit d'Agence Elite et du candidat ;
- de les constituer en fichier en vue d'une utilisation commerciale ou de prospection ;
- d'utiliser les coordonnées des candidats à d'autres fins que le recrutement concerné.

### 9.3 Obligations de protection des données

En recevant un profil, l'Entreprise devient responsable du traitement de ces données pour son propre recrutement. Elle s'engage à :

- respecter la loi n° 29-2019 du 10 octobre 2019 portant protection des données à caractère personnel et, si elle est située en France ou recrute en France, le RGPD et la loi Informatique et Libertés ;
- limiter l'accès aux données aux seules personnes qui participent au recrutement et les soumettre à une obligation de confidentialité ;
- protéger les données par des mesures de sécurité adaptées (accès protégés, pas de partage public des fichiers) ;
- ne pas conserver les données au-delà de la durée nécessaire au recrutement, sauf accord du candidat, et dans les limites fixées par la loi applicable ;
- répondre aux demandes des candidats qui exercent leurs droits (accès, rectification, suppression) et informer Agence Elite de toute demande qui la concerne ;
- informer Agence Elite sans délai de toute perte, fuite ou accès non autorisé aux données transmises.

### 9.4 Confidentialité des informations d'Agence Elite

L'Entreprise garde également confidentiels les avis d'Agence Elite, ses méthodes de sélection et le contenu des tests.

## Article 10. Non-discrimination

L'Entreprise s'engage à sélectionner les candidats uniquement sur leurs compétences, leur expérience et leur aptitude à occuper le poste, conformément à la charte de non-discrimination d'Elite Emploi. Elle s'interdit toute discrimination fondée notamment sur l'âge, le sexe, l'origine, l'ethnie, la nationalité, la religion, le handicap, l'état de santé, la grossesse, la situation familiale, l'orientation sexuelle, les opinions politiques ou l'appartenance syndicale.

Agence Elite refuse toute consigne discriminatoire et peut suspendre le compte d'une Entreprise qui en formule.

## Article 11. Interdiction de contournement

Pour une durée de **12 mois** à compter de la transmission d'un profil, l'Entreprise s'interdit de contourner Agence Elite, notamment :

- en embauchant, directement ou par un intermédiaire, un candidat dont le profil lui a été transmis sans payer le prix de ce CV qualifié ;
- en contactant directement un candidat repéré sur la plateforme avant que son profil ne lui ait été transmis par Agence Elite ;
- en faisant recevoir un profil par une autre entité ou une autre personne pour éviter la facturation.

En cas de contournement, Agence Elite peut facturer le prix de chaque profil concerné, majoré des pénalités de retard prévues à l'article 7.4, sans préjudice de la réparation de son entier préjudice. Elle peut également suspendre ou supprimer le compte de l'Entreprise.

## Article 12. Obligations d'Agence Elite

Agence Elite s'engage à :

- vérifier les offres avant publication dans un délai raisonnable ;
- étudier les candidatures avec sérieux et objectivité ;
- appeler les candidats avant transmission et vérifier, autant que possible, la cohérence de leur parcours ;
- transmettre des profils en rapport avec l'offre ;
- protéger les données des candidats et des Entreprises.

Agence Elite est tenue à une obligation de moyens. Elle ne garantit pas l'embauche, ni le nombre de candidatures, ni la réussite du candidat dans le poste. Elle ne peut être tenue responsable des informations inexactes fournies par un candidat, malgré ses vérifications, ni des relations de travail entre l'Entreprise et le candidat recruté. En tout état de cause, sa responsabilité est limitée aux sommes payées par l'Entreprise au titre des profils concernés.

## Article 13. Durée, suspension et résiliation

Les présentes conditions s'appliquent pendant toute la durée d'utilisation du compte recruteur.

L'Entreprise peut fermer son compte à tout moment en écrivant à contact@agence-elite.fr. Les sommes dues pour les profils déjà transmis restent exigibles, et les obligations des articles 9 (données et confidentialité) et 11 (contournement) continuent de s'appliquer pendant la durée qui y est prévue.

En cas de manquement aux présentes conditions, notamment de défaut de paiement, de diffusion de données, de discrimination, de fausse offre ou de contournement, Agence Elite peut suspendre ou supprimer le compte de l'Entreprise, retirer ses offres et cesser toute transmission, après une mise en demeure restée sans effet pendant 8 jours, ou immédiatement en cas de manquement grave.

## Article 14. Modifications

Agence Elite peut modifier les présentes conditions. L'Entreprise est informée de toute modification importante par e-mail ou par un message sur la plateforme au moins 30 jours avant son entrée en vigueur. Les profils déjà transmis restent soumis aux conditions en vigueur au jour de leur transmission.

## Article 15. Droit applicable et litiges

Les présentes conditions sont soumises au droit de la République du Congo et aux Actes uniformes de l'OHADA. En cas de différend, les parties recherchent une solution amiable. À défaut d'accord dans un délai de 30 jours à compter de la réclamation écrite, le litige est porté devant le tribunal de commerce de Pointe-Noire.

## Article 16. Contact

Agence Elite, Elite Emploi
10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire, République du Congo
E-mail : contact@agence-elite.fr
Téléphones : +242 05 522 29 68 (également WhatsApp) et +242 06 808 38 09
`,nn=`---
titre: "Règlement des tests de compétences d'Elite Emploi"
reference: "AE-EMP-04"
version: "1.0, octobre 2026"
categorie: "Juridique et conformité"
type: "texte"
en_ligne: "/recrutement/reglement-tests"
---

Date d'entrée en vigueur : 17 octobre 2026.

Le présent règlement s'applique à tous les tests de compétences proposés aux candidats sur Elite Emploi, la plateforme de recrutement d'Agence Elite (https://www.agence-elite.fr/recrutement). En commençant un test, vous acceptez ce règlement. Il complète les conditions générales d'utilisation d'Elite Emploi (/recrutement/cgu).

## 1. À quoi servent les tests

Les tests permettent de montrer vos compétences de manière objective, au-delà de votre CV. Leurs résultats :

- sont enregistrés dans votre profil ;
- comptent pour 70 % du score de chacune de vos candidatures (voir section 7) ;
- sont transmis, avec votre profil, aux entreprises auxquelles Agence Elite vous présente.

Passer les tests est gratuit.

## 2. Les tests proposés

Elite Emploi propose 13 tests originaux, conçus par Agence Elite. Chaque test comprend **10 questions**. Une offre d'emploi peut indiquer un ou plusieurs tests demandés pour le poste. Vous pouvez aussi passer d'autres tests librement, pour enrichir votre profil.

## 3. Déroulé d'un test

1. Connectez-vous à votre compte candidat et choisissez un test, depuis la liste des tests ou depuis une offre.
2. Avant de commencer, l'écran vous indique le nom du test, le nombre de questions et le temps disponible. Assurez-vous d'avoir une connexion internet stable et un moment calme.
3. Le chronomètre démarre dès que vous cliquez sur le bouton de démarrage.
4. Répondez aux questions. Vous pouvez valider le test avant la fin du temps.
5. À la fin, votre note s'affiche avec la mention « Réussi » ou « Non réussi ».

### Le chronomètre

Chaque test est chronométré. Le temps restant est affiché pendant toute la durée du test. Le chronomètre continue de tourner si vous quittez la page, fermez l'onglet ou perdez votre connexion. Lorsque le temps est écoulé, le test est clos : seules les réponses enregistrées sont prises en compte et les questions sans réponse comptent comme fausses.

Un test commencé compte comme une tentative, même si vous ne le terminez pas.

### Questions tirées au sort et surveillance

Certains tests puisent leurs questions dans une banque : deux candidats ne reçoivent pas forcément les mêmes questions,
mais le niveau et les compétences évaluées restent comparables. Pendant le test, les sorties de la page du test et les
copier-coller sont enregistrés et signalés au recruteur. Ces signalements ne bloquent pas le test et ne constituent pas, à
eux seuls, une preuve de fraude.

### La note

La note est **calculée par le serveur** d'Elite Emploi, à partir des réponses enregistrées, et non par votre navigateur. Elle ne peut pas être modifiée, ni par vous, ni par une entreprise. Chaque question vaut 10 % de la note.

## 4. Réussite

Un test est **réussi à partir de 60 %**, soit au moins 6 bonnes réponses sur 10.

| Bonnes réponses | Note | Résultat |
|---|---|---|
| 10 | 100 % | Réussi |
| 8 | 80 % | Réussi |
| 6 | 60 % | Réussi |
| 5 | 50 % | Non réussi |
| 3 | 30 % | Non réussi |

Un test non réussi n'est pas éliminatoire en soi : votre note compte quand même dans le score de candidature, et la décision finale appartient toujours à un membre de l'équipe d'Agence Elite.

## 5. Nouvelle tentative

Vous pouvez passer chaque test **une fois tous les 30 jours**. Après une tentative, le même test ne peut être repassé qu'au bout de 30 jours. La date à partir de laquelle vous pouvez le repasser est indiquée dans votre espace.

Toutes vos tentatives sont conservées. Pour le score de vos candidatures, c'est votre **meilleur résultat** à chaque test qui est retenu.

## 6. Règles de loyauté

Les tests doivent refléter **vos propres compétences**. Il est interdit :

- de se faire aider par une autre personne, de quelque manière que ce soit (présence à vos côtés, appel, message, partage d'écran) ;
- de faire passer le test par une autre personne ;
- d'utiliser un outil ou un service pour obtenir les réponses, notamment un assistant d'intelligence artificielle, sauf si l'énoncé l'autorise expressément ;
- de créer un autre compte pour repasser un test avant 30 jours ou pour connaître les questions à l'avance ;
- de copier, photographier, enregistrer, diffuser ou vendre les questions ou les réponses ;
- de tenter de modifier le fonctionnement du test, du chronomètre ou du calcul de la note.

Les documents de référence personnels (cours, notes) ne sont autorisés que si l'énoncé du test le précise.

### Contrôles et sanctions

Agence Elite peut contrôler la cohérence des résultats, notamment lors de l'entretien téléphonique, par exemple en vous posant des questions sur les sujets du test.

En cas de tricherie ou de tentative de tricherie, Agence Elite peut, selon la gravité :

- annuler le résultat concerné ;
- annuler tous vos résultats ;
- écarter vos candidatures en cours ;
- suspendre ou supprimer votre compte.

Vous êtes informé de la mesure et pouvez la contester en écrivant à contact@agence-elite.fr.

## 7. Le système de points des candidatures

Chaque candidature reçoit un **score sur 100**, calculé automatiquement selon trois critères.

| Critère | Points | Règle de calcul |
|---|---|---|
| Résultats aux tests | 70 | Moyenne de vos meilleurs résultats aux tests demandés par l'offre. Un test demandé mais non passé compte 0. Si l'offre ne demande aucun test, on prend la moyenne de tous les tests que vous avez passés. Points = 70 × moyenne |
| Profil complet | 20 | CV déposé : 10 points ; téléphone renseigné : 5 points ; ville et pays renseignés : 5 points |
| Message de motivation | 10 | 10 points si votre message de motivation compte au moins 50 caractères ; sinon 0 |
| **Total** | **100** | |

### Niveaux

| Score | Niveau |
|---|---|
| 80 et plus | Excellent |
| 60 à 79 | Bon |
| 40 à 59 | À renforcer |
| Moins de 40 | Insuffisant |

### Exemple chiffré

Aïcha postule à une offre qui demande **trois tests** : A, B et C.

- Test A : elle l'a passé une fois et a obtenu 90 %.
- Test B : elle l'a passé deux fois, avec 50 % puis 70 %. Son meilleur résultat, 70 %, est retenu.
- Test C : elle ne l'a pas encore passé. Il compte 0 %.

**Résultats aux tests** : moyenne = (90 + 70 + 0) ÷ 3 = 53,3 %. Points = 70 × 53,3 % = **37,3 points**.

**Profil complet** : elle a déposé son CV (10 points), renseigné son téléphone (5 points), sa ville et son pays (5 points) : **20 points**.

**Message de motivation** : son message compte 180 caractères, donc plus de 50 : **10 points**.

**Score total** : 37,3 + 20 + 10 = **67,3 sur 100**, niveau « Bon ».

Si Aïcha passe le test C et obtient 80 %, sa moyenne devient (90 + 70 + 80) ÷ 3 = 80 %, soit 70 × 80 % = 56 points. Son score passe à 56 + 20 + 10 = **86 sur 100**, niveau « Excellent ».

À l'inverse, si elle n'avait pas déposé de CV et avait écrit un message de 30 caractères seulement, elle aurait perdu 10 + 10 = 20 points.

### Conseils pour améliorer votre score

- Passez tous les tests demandés par l'offre : un test non passé compte 0.
- Complétez votre profil : CV, téléphone, ville et pays.
- Rédigez un vrai message de motivation, d'au moins 50 caractères, adapté au poste.
- Si un résultat est faible, préparez-vous et repassez le test au bout de 30 jours.

### La décision reste humaine

Le score aide Agence Elite à trier les candidatures. **Il ne décide pas à votre place.** Chaque candidature est examinée par l'équipe d'Agence Elite, et les candidats présélectionnés sont appelés pour un entretien téléphonique avant toute transmission de leur profil à une entreprise. Un score élevé ne garantit pas l'embauche, et un score plus faible n'empêche pas d'être retenu.

## 8. Incidents techniques

Si un problème technique indépendant de votre volonté (panne de la plateforme, erreur d'affichage) vous empêche de terminer un test, signalez-le à contact@agence-elite.fr dans les 48 heures en indiquant le test, la date et l'heure. Après vérification, Agence Elite peut annuler la tentative et vous permettre de repasser le test sans attendre 30 jours. Les coupures de votre propre connexion internet ou de votre appareil ne donnent pas droit à une nouvelle tentative.

## 9. Confidentialité des tests et de vos résultats

Les questions des tests sont la propriété d'Agence Elite et sont confidentielles.

Vos résultats sont visibles par vous et par Agence Elite. Ils ne sont communiqués à une entreprise que lorsque Agence Elite lui transmet votre profil. Leur traitement est décrit dans la politique de confidentialité d'Elite Emploi (/recrutement/confidentialite).

## 10. Modifications

Agence Elite peut faire évoluer les tests (ajout, mise à jour ou retrait de questions ou de tests) et le présent règlement. Les modifications importantes sont annoncées sur la plateforme. Les résultats déjà obtenus restent enregistrés.

## 11. Contact

Pour toute question sur les tests : contact@agence-elite.fr, ou par téléphone et WhatsApp au +242 05 522 29 68.
`,tn=`---
titre: "Charte de non-discrimination d'Elite Emploi"
reference: "AE-EMP-05"
version: "1.0, octobre 2026"
categorie: "Juridique et conformité"
type: "texte"
en_ligne: "/recrutement/non-discrimination"
---

Date d'entrée en vigueur : 17 octobre 2026.

## Préambule

Elite Emploi, la plateforme de recrutement d'Agence Elite, repose sur une conviction simple : chaque candidat doit être jugé sur ce qu'il sait faire. Les tests de compétences, le score de candidature et l'entretien téléphonique ont été conçus dans ce but.

La présente charte fixe les engagements d'Agence Elite et des entreprises qui recrutent sur Elite Emploi. Elle s'applique à toutes les étapes du recrutement : rédaction et publication des offres, étude des candidatures, transmission des profils, entretiens et décision d'embauche.

Elle s'inscrit dans le respect de la Constitution et du Code du travail de la République du Congo et, pour les recrutements en France, du droit français qui interdit les discriminations à l'embauche.

Toute entreprise qui publie une offre sur Elite Emploi accepte la présente charte.

## 1. Le principe : sélectionner sur les compétences

Les candidats sont sélectionnés uniquement sur des critères objectifs liés au poste :

- les compétences, vérifiées notamment par les tests ;
- la formation et les diplômes requis pour le poste ;
- l'expérience professionnelle ;
- l'aptitude à exercer les missions, la motivation et la disponibilité.

## 2. Les critères interdits

Aucun candidat ne peut être écarté, défavorisé ou préféré en raison de :

- son âge ;
- son sexe ou son identité de genre ;
- son origine, son ethnie, sa nationalité réelle ou supposée, sa région ou sa langue maternelle ;
- sa religion ou ses convictions ;
- son handicap ou son état de santé ;
- sa grossesse ou sa maternité ;
- sa situation familiale ou matrimoniale, le fait d'avoir ou non des enfants ;
- son orientation sexuelle ;
- ses opinions politiques ou philosophiques ;
- son appartenance ou son activité syndicale ;
- son apparence physique, sa taille ou son poids ;
- son nom de famille, son lieu de résidence ou son quartier ;
- ses relations personnelles, ses recommandations familiales ou son appartenance à un réseau.

Une exigence liée à l'un de ces critères n'est admise que lorsqu'elle est imposée par la loi ou constitue une exigence professionnelle essentielle et déterminante, proportionnée au but recherché (par exemple un âge minimal légal pour certains postes, ou une habilitation exigée par la réglementation). En cas de doute, Agence Elite en décide avant la publication de l'offre.

## 3. Les engagements d'Agence Elite

Agence Elite s'engage à :

1. **Vérifier chaque offre** avant publication et refuser toute mention discriminatoire, par exemple « femme de moins de 30 ans », « homme exigé », « originaire de telle région », « célibataire sans enfant », « photo obligatoire et belle présentation ».
2. **Refuser toute consigne discriminatoire** d'une entreprise, même formulée oralement, et ne jamais trier les candidatures selon un critère interdit.
3. **Utiliser des critères objectifs** : le score de candidature repose uniquement sur les résultats aux tests, la complétude du profil et la présence d'un message de motivation. Il ne prend en compte ni l'âge, ni le sexe, ni l'origine, ni aucun autre critère interdit.
4. **Garder une décision humaine** : le score aide au tri, mais chaque candidature est examinée par une personne, et les candidats présélectionnés sont appelés.
5. **Mener des entretiens téléphoniques centrés sur le poste**, sans questions sur la vie privée, la religion, la situation familiale, un projet de grossesse ou l'état de santé.
6. **Rédiger des avis et des notes internes objectifs**, fondés sur les compétences et l'expérience.
7. **Ne pas demander de données sensibles** aux candidats et ne pas les utiliser si elles figurent dans un CV.
8. **Faciliter l'accès aux personnes en situation de handicap**, en étudiant toute demande d'adaptation pour le passage des tests ou des entretiens.
9. **Former son équipe** de recrutement au respect de la présente charte.
10. **Traiter chaque signalement** avec sérieux et confidentialité.

## 4. Les engagements des entreprises

L'entreprise qui recrute sur Elite Emploi s'engage à :

1. **Rédiger des offres neutres**, décrivant les missions et les compétences requises, sans critère interdit. Les intitulés de poste s'adressent à toutes et à tous.
2. **Examiner les profils transmis sur leurs seuls mérites professionnels**, sans écarter un candidat pour un critère interdit.
3. **Conduire des entretiens respectueux**, sans questions sur la vie privée, la religion, la situation familiale, la grossesse, l'état de santé ou les opinions.
4. **Ne demander aucune somme d'argent** ni contrepartie aux candidats.
5. **Motiver ses décisions** auprès d'Agence Elite par des éléments liés au poste lorsqu'un profil n'est pas retenu, si Agence Elite le demande.
6. **Envisager des aménagements raisonnables** pour les candidats en situation de handicap.
7. **Respecter la confidentialité** des informations reçues sur les candidats.
8. **Informer Agence Elite** de toute difficulté liée à la présente charte.

## 5. Signaler une discrimination

Si vous êtes candidat et pensez avoir été victime d'une discrimination, ou si vous êtes témoin d'une pratique contraire à la présente charte, signalez-le à Agence Elite :

- par e-mail : contact@agence-elite.fr ;
- par téléphone ou WhatsApp : +242 05 522 29 68 ;
- par courrier : Agence Elite, 10 avenue Stéphane Tchitchelle, Centre-ville, BP 761, Pointe-Noire, République du Congo.

Votre signalement est traité de manière confidentielle. Aucun candidat ne sera pénalisé pour avoir signalé de bonne foi une situation. Agence Elite vous répond dans un délai de 15 jours.

Ce signalement ne vous prive pas du droit de saisir l'inspection du travail ou les juridictions compétentes. En France, vous pouvez également saisir le Défenseur des droits.

## 6. Sanctions

En cas de manquement à la présente charte, Agence Elite peut, selon la gravité :

- refuser ou retirer une offre ;
- suspendre la transmission de profils ;
- suspendre ou supprimer le compte de l'entreprise ou du candidat concerné.

Ces mesures sont prévues par les conditions générales d'utilisation (/recrutement/cgu) et les conditions recruteurs (/recrutement/conditions-recruteurs).

## 7. Mise à jour

La présente charte peut être mise à jour par Agence Elite. La version en vigueur est toujours disponible à l'adresse /recrutement/non-discrimination.
`,sn=`# Veille emploi et Talent Pool Elite

*Version du 2 décembre 2026.*

## 1. Offres repérées sur d'autres sites

Pour aider les candidats à trouver plus d'opportunités au Congo, Elite Emploi recense des offres d'emploi publiées
publiquement sur d'autres sites (agences publiques, sites d'emploi, flux officiels). Chaque offre ainsi repérée :

- porte la mention **« Offre externe »** et le nom de sa source ;
- renvoie vers **l'annonce d'origine**, qui seule fait foi ;
- est limitée à un **court résumé** (titre, entreprise, lieu, contrat, principales exigences) ;
- est vérifiée par l'équipe Agence Elite avant d'être affichée, sauf pour une source que l'équipe a explicitement
  autorisée à la publication directe ;
- est retirée automatiquement après sa date limite ou quand elle n'est plus visible sur sa source.

Notre robot s'identifie par le nom \`EliteEmploiVeille/1.0\`, respecte le fichier \`robots.txt\` de chaque site, limite le
nombre de pages lues et **ne contourne aucune protection** (connexion, contrôle anti-robot, limitation d'accès). Une
source n'est collectée qu'après que l'équipe a vérifié ses conditions d'utilisation.

**Vous êtes éditeur d'un de ces sites ou l'entreprise concernée ?** Pour demander la correction ou le retrait d'une
offre, ou l'arrêt de la collecte de votre site, écrivez à contact@agence-elite.fr : nous traitons la demande sans délai.

## 2. Candidater à une offre externe

- **« Postuler sur le site d'origine »** : vous êtes dirigé vers l'annonce d'origine. Elite Emploi garde seulement la
  trace que vous y êtes allé ; la candidature se fait sur l'autre site.
- **« Postuler via Elite Emploi »** (seulement quand l'équipe l'a prévu) : votre candidature est enregistrée, puis un
  membre de l'équipe Agence Elite la transmet lui-même à l'entreprise. Elle n'est jamais envoyée automatiquement.
  Vous êtes prévenu quand la transmission est faite.

## 3. Talent Pool Elite

Le Talent Pool permet à Agence Elite de vous proposer à des entreprises qui recrutent, même pour des postes auxquels
vous n'avez pas postulé. Il repose **uniquement sur votre accord** :

- la case est **facultative et décochée** par défaut, dans votre profil ;
- votre accord est **daté et conservé** avec la version du texte accepté ;
- vous pouvez le **retirer à tout moment** depuis votre profil : vous sortez alors immédiatement des recherches et des
  dossiers en préparation.

Les entreprises **n'ont pas accès** au Talent Pool. Seule l'équipe Agence Elite y fait des recherches. Quand elle
présente des profils à une entreprise, elle prépare un dossier, **anonyme par défaut** (sans nom, coordonnées ni CV),
et chaque transmission est enregistrée (date, destinataire, candidats concernés). Les coordonnées et le CV ne sont
communiqués qu'avec votre accord pour l'opportunité concernée.

## 4. Score Elite Match

Le score Elite Match compare votre profil à une offre selon des critères visibles (compétences, tests, expérience,
formation, localisation, langues, métier), chacun expliqué. Il aide l'équipe à trier ; **il ne décide jamais à la
place d'un recruteur**. Vous pouvez demander les explications du score et présenter vos observations à contact@agence-elite.fr.
`,rn={AE_SOCIETE:"GROUPE 7M SERVICES",AE_FORME:"SARL",AE_CAPITAL:"1 000 000 FCFA",AE_RCCM:"CG-PNR-01-2016-B12-00884",AE_NIU:"M2016110000159132",AE_SIEGE:"avenue Marien Ngouabi, KM4, Immeuble Le Kangourou, Pointe-Noire, République du Congo",AE_REPRESENTANT:"M. KIBELO-MAZONGA Guy Blaise",AE_FONCTION:"Gérant",AE_BANQUE:null},se={cgu:{titre:"Conditions générales d’utilisation",md:Xe,pdf:"conditions-generales-utilisation.pdf"},confidentialite:{titre:"Politique de confidentialité",md:Ye,pdf:"politique-de-confidentialite.pdf"},"conditions-recruteurs":{titre:"Conditions recruteurs",md:en,pdf:"conditions-recruteurs.pdf"},"reglement-tests":{titre:"Règlement des tests",md:nn,pdf:"reglement-des-tests.pdf"},"non-discrimination":{titre:"Charte de non-discrimination",md:tn,pdf:"charte-non-discrimination.pdf"},veille:{titre:"Veille emploi et Talent Pool",md:sn}};function ln(){const{page:u="cgu"}=ve(),e=se[u],n=be.useMemo(()=>{if(!e)return"";const t=e.md.replace(/^---[\s\S]*?\n---\n/,"").replace(/, enseigne commerciale exploitée par \{\{AE_SOCIETE\}\}, \{\{AE_FORME\}\}, RCCM \{\{AE_RCCM\}\}(, NIU \{\{AE_NIU\}\})?/g," (identification juridique complète dans la version PDF)").replace(/, dont le siège social est situé \{\{AE_SIEGE\}\}|, siège social \{\{AE_SIEGE\}\}/g,"").replace(/^Représentée par \{\{AE_REPRESENTANT\}\}, \{\{AE_FONCTION\}\}\.?\n?/m,"").replace(/\{\{(\w+)\}\}/g,(s,i)=>(["AE_BANQUE"].includes(i)?rn[i]:null)??"communiqué sur simple demande");return d.parse(t,{async:!1})},[e]);return e?A.jsxs("div",{className:"mx-auto max-w-3xl px-4 py-10 sm:px-6",children:[A.jsx("div",{className:"mb-6 flex flex-wrap gap-2 text-xs",children:Object.entries(se).map(([t,s])=>A.jsx(K,{to:`/legal/${t}`,className:`rounded-md border px-2.5 py-1 ${t===u?"border-marine-600 bg-marine-50 text-marine-800":"border-slate-200 text-slate-600 hover:border-slate-300"}`,children:s.titre},t))}),A.jsx("article",{className:"prose-ee",dangerouslySetInnerHTML:{__html:n}}),e.pdf&&A.jsx("a",{href:`/documents/${e.pdf}`,className:"lien mt-8 inline-block text-sm",target:"_blank",rel:"noreferrer",children:"Télécharger en PDF"})]}):A.jsxs("div",{className:"mx-auto max-w-3xl px-4 py-16 text-sm",children:["Page introuvable. ",A.jsx(K,{to:"/",className:"lien",children:"Accueil"})]})}export{ln as Legal};
