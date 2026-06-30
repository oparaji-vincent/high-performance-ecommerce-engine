import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Get inventory for a product
router.get('/:product_id', async (req, res, next) => {
  try {
    const { product_id } = req.params;

    const result = await pool.query(
      'SELECT * FROM inventory WHERE product_id = $1',
      [product_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inventory not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Reserve inventory
router.post('/reserve', async (req, res, next) => {
  try {
    const { product_id, quantity } = req.body;

    if (!product_id || !quantity) {
      return res.status(400).json({ error: 'product_id and quantity are required' });
    }

    // Get current inventory
    const inventoryResult = await pool.query(
      'SELECT * FROM inventory WHERE product_id = $1',
      [product_id]
    );

    if (inventoryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Inventory not found' });
    }

    const inventory = inventoryResult.rows[0];

    if (inventory.available_quantity < quantity) {
      return res.status(400).json({
        error: 'Insufficient inventory',
        available: inventory.available_quantity,
        requested: quantity,
      });
    }

    // Update inventory
    const updateResult = await pool.query(
      'UPDATE inventory SET reserved_quantity = reserved_quantity + $1, available_quantity = available_quantity - $1, last_updated = CURRENT_TIMESTAMP WHERE product_id = $2 RETURNING *',
      [quantity, product_id]
    );

    res.json({
      message: 'Inventory reserved',
      inventory: updateResult.rows[0],
    });
  } catch (error) {
    next(error);
  }
});

// Release reserved inventory
router.post('/release', async (req, res, next) => {
  try {
    const { product_id, quantity } = req.body;

    if (!product_id || !quantity) {
      return res.status(400).json({ error: 'product_id and quantity are required' });
    }

    const result = await pool.query(
      'UPDATE inventory SET reserved_quantity = GREATEST(0, reserved_quantity - $1), available_quantity = available_quantity + $1, last_updated = CURRENT_TIMESTAMP WHERE product_id = $2 RETURNING *',
      [quantity, product_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inventory not found' });
    }

    res.json({
      message: 'Inventory released',
      inventory: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
});

export default router;
