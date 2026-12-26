/**
 * SKINNOVA - Skincare Products Controller
 */
const productsService = require('./products.service');

async function listProducts(req, res, next) {
  try {
    const { max_comedogenic, category, condition, skin_type } = req.query;
    const products = await productsService.getProducts({
      maxComedogenic: max_comedogenic !== undefined ? parseInt(max_comedogenic, 10) : 2,
      category,
      condition,
      skinType: skin_type
    });

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (err) {
    next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const product = await productsService.getProductById(req.params.id);
    res.status(200).json({
      success: true,
      data: product
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProducts,
  getProduct
};
