import {db} from "./firebase.js";
import {
    collection, // truy cập vào 1 collection trong firestore
    getDocs, // Lấy dữ liệu từ collection
    query, // Tạo truy vấn để lấy dữ liệu theo điều kiện
    //orderBy // sắp xếp dữ liệu
} from "https://www.gstatic.com/firebasejs/12.12.0/firebase-firestore.js";

export async function getProducts() {
        const productsQuery = query(
            collection(db, "products")
    )
    const snapshot = await getDocs(productsQuery);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function getProductSite() {
        const productsQuery = query(
            collection(db, "product-site")
    )
    const snapshot = await getDocs(productsQuery);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}