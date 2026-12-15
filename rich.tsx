import React,{useState} from 'react'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import breaks from 'remark-breaks'
import {Check,Copy} from 'lucide-react'

function normalize(text){
 let fence=''
 return text.replace(/\r\n?/g,'\n').split('\n').map(line=>{
 const match=line.match(/^\s*(`{3,}|~{3,})/)
 if(match){
 if(!fence)fence=match[1]
 else if(match[1].startsWith(fence))fence=''
 return line
 }
 if(fence)return line
 if(/^\s*\\?\|/.test(line)){
 line=line.replace(/^(\s*)\\\|/,'$1|')
 if(/\|\s*:?-{3,}:?\s*\|/.test(line))line=line.replace(/\|[ \t]+\|(?=\s*(?:[-:]|\d+\s*\|))/g,'|\n|')
 }
 return line.split(/(`+[^`]*`+)/g).map((part,i)=>i%2?part:part.replace(/\\?<br\s*\/?>/gi,' <br> ').replace(/[ \t]*\\$/,'')).join('')
 }).join('\n')
}
function patch(){
 return tree=>{
 function visit(node){
 if(!node.children)return
 node.children.forEach((v,i)=>{
 if(v.type==='html'&&/^<br\s*\/?>$/i.test(v.value))node.children[i]={type:'break'}
 else visit(v)
 })
 }
 visit(tree)
 }
}
function Code({children}){
 const [done,D]=useState(false)
 const val=String(children?.props?.children??'').replace(/\n$/,'')
 return <div className="snippet"><button onClick={async()=>{await window.vile('copy',val);D(true);setTimeout(()=>D(false),1400)}}>{done?<Check/>:<Copy/>}</button><pre>{children}</pre></div>
}
const tags=children=>React.Children.toArray(children).filter(React.isValidElement)
function Table({children}){
 const [head,body]=tags(children)
 const cols=tags(tags(head?.props.children)[0]?.props.children)
 if(cols.length<=4)return <div className="tableScroll"><table>{children}</table></div>
 return <div className="records">{tags(body?.props.children).map((tr,n)=><div className="record" key={n}>{tags(tr.props.children).map((cell,j)=><div key={j}><div>{cols[j]?.props.children}</div><div>{cell.props.children}</div></div>)}</div>)}</div>
}
const components={img:({alt})=><span>{alt}</span>,a:({children,href})=><span>{children} {href}</span>,pre:Code,table:Table}
export default function RichText({text}){
 return <div className="rich"><Markdown remarkPlugins={[gfm,patch,breaks]} components={components} skipHtml>{normalize(text)}</Markdown></div>
}
