// Objeto utilitario para trabajar con localStorage
const LS = {
  // Obtiene un valor desde localStorage por clave y lo convierte a JSON
  get(key, fallback){
    // Intenta leer el valor almacenado. Si falla o es null, devuelve el valor alternativo (fallback)
    try{ return JSON.parse(localStorage.getItem(key)) ?? fallback; }catch{ return fallback; }
  },
  // Guarda un valor en localStorage convirtiéndolo a JSON
  set(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
};

// Función auto‐ejecutable que carga datos iniciales si no existen
(function seed(){
  // Si todavía no existen usuarios en localStorage...
  if(!localStorage.getItem('users')){
    // ...creamos un arreglo con los usuarios por defecto
    const users = [
      {username:'admin',    password:'admin123',     role:'admin'},
      {username:'vendedor', password:'vendedor123',  role:'seller'}
    ];
    // Los guardamos en localStorage
    LS.set('users', users);
  }

  // Si todavía no existen productos...
  if(!localStorage.getItem('products')){
    // ...creamos el listado de productos por defecto
    const products = [
      {id:1, name:'Camisa básica', price:45000,  stock:20, image:'assets/images/2.jpg', description:'Camisa de algodón 100%'},
      {id:2, name:'Jeans',         price:99000,  stock:15, image:'assets/images/3.jpg', description:'Jeans clásico entallado'},
      {id:3, name:'Chaqueta',      price:159000, stock:10, image:'assets/images/3.jpg', description:'Chaqueta ligera para clima frío'},
      {id:4, name:'Vestido',       price:129000, stock:8,  image:'assets/images/prod4.svg', description:'Vestido fresco para verano'},
      {id:5, name:'Zapatos',       price:179000, stock:12, image:'assets/images/prod5.svg', description:'Zapatillas cómodas'},
      {id:6, name:'Gorra',         price:35000,  stock:25, image:'assets/images/prod6.svg', description:'Gorra unisex ajustable'}
    ];
    // Guardamos los productos en localStorage
    LS.set('products', products);
  }

  // Si no existe un carrito creado...
  if(!localStorage.getItem('cart')){
    // ...creamos un carrito vacío
    LS.set('cart', []);
  }
})();

// Objeto que gestiona la autenticación de usuarios
const Auth = {
  // Obtiene el usuario actualmente logueado (o null)
  current(){ return LS.get('currentUser', null); },
  // Método para iniciar sesión
  login(username, password){
    const users = LS.get('users', []);                       // obtenemos los usuarios
    const found = users.find(u=>u.username===username && u.password===password); // buscamos coincidencia
    if(found){                                               // si existe
      LS.set('currentUser', found);                          // lo guardamos como usuario actual
      return found;                                          // y lo retornamos
    }
    return null;                                             // si no existe, devolvemos null
  },
  // Registrar un usuario nuevo
  register(username, password, role){
    const users = LS.get('users', []);
    // Verificamos si ya existe un usuario con ese nombre
    if(users.some(u=>u.username===username)) throw new Error('Usuario ya existe');
    const user = {username, password, role}; // creamos el nuevo usuario
    users.push(user);                         // lo añadimos a la lista
    LS.set('users', users);                   // guardamos la lista actualizada
    return user;                              // devolvemos el nuevo usuario
  },
  // Cierra la sesión quitando el usuario actual
  logout(){ localStorage.removeItem('currentUser'); }
};

// Objeto que maneja las operaciones sobre los productos
const Products = {
  // Obtiene todos los productos
  all(){ return LS.get('products', []); },
  // Guarda la lista de productos
  save(list){ LS.set('products', list); },
  // Crea un producto nuevo
  create(p){
    const list = Products.all();                                   // obtenemos todos
    const id = list.length? Math.max(...list.map(x=>x.id))+1 : 1;  // generamos un id nuevo
    const prod = {...p, id};                                       // construimos el producto con id
    list.push(prod);                                               // lo agregamos a la lista
    Products.save(list);                                           // guardamos la lista
    return prod;                                                   // lo retornamos
  },
  // Actualiza un producto existente
  update(id, data){
    const list = Products.all().map(p=>p.id===id? {...p, ...data} : p); // modificamos el producto indicado
    Products.save(list);                                                 // guardamos la lista modificada
  },
  // Elimina un producto
  remove(id){
    const list = Products.all().filter(p=>p.id!==id); // quitamos el producto con ese id
    Products.save(list);                              // guardamos la lista
  },
  // Busca un producto por id
  find(id){ return Products.all().find(p=>p.id===id); }
};

// Objeto que gestiona el carrito de compras
const Cart = {
  // Obtiene los ítems del carrito
  list(){ return LS.get('cart', []); },
  // Guarda el carrito
  save(list){ LS.set('cart', list); },
  // Agrega un producto al carrito
  add(productId, qty=1){
    const list = Cart.list();                                 // se obtiene el carrito
    const item = list.find(i=>i.productId===productId);       // buscamos si ya existe el producto
    if(item){ item.qty += qty; } else { list.push({productId, qty}); } // si existe sumamos, sino lo agregamos
    Cart.save(list);                                          // guardamos el carrito actualizado
  },
  // Cambia la cantidad de un producto del carrito
  setQty(productId, qty){
    const list = Cart.list().map(i=>i.productId===productId? {...i, qty} : i);
    Cart.save(list);
  },
  // Quita un producto del carrito
  remove(productId){
    const list = Cart.list().filter(i=>i.productId!==productId);
    Cart.save(list);
  },
  // Vacía todo el carrito
  clear(){ Cart.save([]); }
};

// Formatea números como moneda colombiana
function formatCurrency(n){ 
  return new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n); 
}

// Actualiza el encabezado (header) según el usuario y carrito
function syncHeader(){
  const user = Auth.current();                         // usuario actual
  const loginBtn  = document.getElementById('loginBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  if(user){ 
    // Si hay usuario logueado, mostramos su nombre y rol
    if(loginBtn)  loginBtn.textContent  = user.username + ' (' + (user.role==='admin'?'Admin':'Vendedor') + ')';
    if(logoutBtn) logoutBtn.style.display = 'inline-block';
  }else{
    // Si no hay usuario, mostramos botón de "Login"
    if(loginBtn)  loginBtn.textContent = 'Login';
    if(logoutBtn) logoutBtn.style.display = 'none';
  }

  // Actualizamos el contador del mini‐carrito
  const mini = document.getElementById('miniCartCount');
  if(mini){
    const count = Cart.list().reduce((a,b)=>a+b.qty,0);
    mini.textContent = count;
  }
}

// Cuando el documento está totalmente cargado...
document.addEventListener('DOMContentLoaded', ()=>{
  syncHeader(); // sincronizamos el encabezado
  const logoutBtn = document.getElementById('logoutBtn');
  // si existe el botón de logout, le agregamos un evento click
  if(logoutBtn){
    logoutBtn.addEventListener('click', ()=>{ 
      Auth.logout();               // cerramos la sesión
      location.href='index.html';  // y redirigimos a la página principal
    });
  }
});


