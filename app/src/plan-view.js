// Keep map features in their cartographic order while panning and zooming.
// Each frame supplies live data. Only changed attributes touch the SVG DOM.
(function(Y){
 'use strict';
 class PlanDrawing {
  constructor(svg,create){
   this.svg=svg;
   this.create=create;
   this.nodes=new Map();
   this.order=[];
   this.frame=0;
  }
  begin(){this.frame++;this.order.length=0;}
  mark(id,tag,attributes,text=null,title=null){
   let item=this.nodes.get(id);
   if(!item||item.element.localName!==tag){
    item?.element.remove();
    item={element:this.create(tag),attributes:{},text:null,title:null};
    this.nodes.set(id,item);
   }
   const element=item.element;
   for(const key in item.attributes)if(!(key in attributes))element.removeAttribute(key);
   for(const key in attributes){
    if(item.attributes[key]!==attributes[key])element.setAttribute(key,attributes[key]);
   }
   item.attributes=attributes;
   if(text!==null&&item.text!==text){element.textContent=text;item.text=text;}
   if(title!==null){
    if(!item.title){item.title=this.create('title');element.append(item.title);}
    if(item.title.textContent!==title)item.title.textContent=title;
   }else if(item.title){item.title.remove();item.title=null;}
   item.frame=this.frame;
   this.order.push(element);
   return element;
  }
  end(){
   for(const [id,item] of this.nodes)if(item.frame!==this.frame){
    item.element.remove();
    this.nodes.delete(id);
   }
   // Prune first: leaving the viewport must not move every surviving sibling.
   let next=this.svg.firstElementChild;
   for(const element of this.order){
    if(element!==next)this.svg.insertBefore(element,next);
    next=element.nextElementSibling;
   }
  }
 }
 Y.PlanDrawing=PlanDrawing;
})(YY);
