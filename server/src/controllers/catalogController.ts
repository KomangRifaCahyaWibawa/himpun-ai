import type { Request, Response } from 'express'
import {
  getProductDetail,
  listBusinesses,
  listProducts,
  listSupplierPrices,
  listSuppliers,
} from '../services/catalogService.js'
import type {
  ProductListQuery,
  SupplierPriceListQuery,
} from '../types/schemas.js'

export async function getBusinesses(req: Request, res: Response) {
  const data = await listBusinesses(req.supabase!)
  res.json({ data })
}

export async function getProducts(req: Request, res: Response) {
  const query = req.validated.query as ProductListQuery
  const data = await listProducts(req.supabase!, query)
  res.json({ data })
}

export async function getProduct(req: Request, res: Response) {
  const { id } = req.validated.params as { id: string }
  const data = await getProductDetail(req.supabase!, id)
  res.json({ data })
}

export async function getSuppliers(req: Request, res: Response) {
  const data = await listSuppliers(req.supabase!)
  res.json({ data })
}

export async function getSupplierPrices(req: Request, res: Response) {
  const query = req.validated.query as SupplierPriceListQuery
  const data = await listSupplierPrices(req.supabase!, query)
  res.json({ data })
}
