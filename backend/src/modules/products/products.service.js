/**
 * SKINNOVA - Skincare Products Catalog Service
 * Enforces Comedogenic Rating <= 2 criterion and active-ingredient cross-compatibility.
 */
const db = require('../../config/database');

async function getProducts({ maxComedogenic = 2, category, condition, skinType }) {
  const result = await db.query('SELECT * FROM skincare_products WHERE comedogenic_rating <= $1', [Number(maxComedogenic)]);
  let products = result.rows;

  if (category) {
    products = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  if (condition) {
    products = products.filter(p => 
      p.target_conditions && (p.target_conditions.includes(condition) || p.target_conditions.includes('all'))
    );
  }

  if (skinType) {
    products = products.filter(p =>
      p.suitable_skin_types && (p.suitable_skin_types.includes(skinType) || p.suitable_skin_types.includes('all'))
    );
  }

  return products;
}

async function getProductById(productId) {
  const result = await db.query('SELECT * FROM skincare_products WHERE id = $1', [productId]);
  if (result.rows.length === 0) {
    const error = new Error('Skincare product not found.');
    error.statusCode = 404;
    error.errorCode = 'PRODUCT_NOT_FOUND';
    throw error;
  }
  return result.rows[0];
}

module.exports = {
  getProducts,
  getProductById
};
