migrate((app) => {
 const users = app.findCollectionByNameOrId('users');
 const rule = "@request.auth.id != '' && owner = @request.auth.id";
 let wishlist;
 try { wishlist = app.findCollectionByNameOrId('wishlist'); } catch (_) {
  wishlist = new Collection({name:'wishlist',type:'base',listRule:rule,viewRule:rule,createRule:"@request.auth.id != '' && @request.body.owner = @request.auth.id",updateRule:null,deleteRule:rule,fields:[{name:'owner',type:'relation',collectionId:users.id,maxSelect:1,required:true,cascadeDelete:true},{name:'product_id',type:'text',required:true,max:100},{name:'handle',type:'text',required:true,max:255},{name:'title',type:'text',required:true,max:255},{name:'image',type:'text',max:2000},{name:'created',type:'autodate',onCreate:true,onUpdate:false},{name:'updated',type:'autodate',onCreate:true,onUpdate:true}],indexes:['CREATE UNIQUE INDEX idx_wishlist_owner_product ON wishlist (owner, product_id)']});
  app.save(wishlist);
 }
 let enquiries;
 try { enquiries = app.findCollectionByNameOrId('enquiries'); } catch (_) {
  enquiries = new Collection({name:'enquiries',type:'base',createRule:'',listRule:null,viewRule:null,updateRule:null,deleteRule:null,fields:[{name:'name',type:'text',required:true,max:100},{name:'email',type:'email',required:true},{name:'subject',type:'text',required:true,max:200},{name:'message',type:'text',required:true,max:5000},{name:'created',type:'autodate',onCreate:true,onUpdate:false},{name:'updated',type:'autodate',onCreate:true,onUpdate:true}]});
  app.save(enquiries);
 }
}, (app) => {app.delete(app.findCollectionByNameOrId('wishlist'));app.delete(app.findCollectionByNameOrId('enquiries'));});
