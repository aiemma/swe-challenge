import { Router } from "express";

import { UserRepository } from
  "../repositories/user.repository";

import { GroupRepository } from
  "../repositories/group.repository";

import { ProductRepository } from
  "../repositories/product.repository";

import { ProductService } from
  "../services/product.service";

import { ProductController } from
  "../controllers/product.controller";

import { authMiddleware } from
  "../middlewares/auth.middleware";

import { productRateLimiter } from
  "../middlewares/rate-limit.middleware";

const router = Router();

const userRepository = new UserRepository();
const groupRepository = new GroupRepository();
const productRepository = new ProductRepository();

const productService = new ProductService(
  userRepository,
  groupRepository,
  productRepository
);

const productController = new ProductController(
  productService
);

router.get(
  "/",
  authMiddleware,
  productRateLimiter,
  productController.list
);

export default router;