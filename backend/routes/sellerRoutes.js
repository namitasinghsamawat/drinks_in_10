const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const checkSeller = require("../middleware/checkSeller");

const { registerSeller, loginSeller, updateDeliveryPincodes, getDeliveryPincodes } = require("../controllers/sellerController");

router.post("/register",registerSeller);
router.post("/login",loginSeller);
router.put("/delivery-pincodes",authMiddleware, checkSeller, updateDeliveryPincodes);
router.get("/delivery-pincodes", authMiddleware, checkSeller, getDeliveryPincodes);

module.exports = router;