import type {
  DemoState,
  Customer,
  Loan,
  Payment,
  Product,
} from "@lendflow/demo-data";
export type CatalogReference = {
  id: string;
  name: string;
  description: string;
  active: boolean;
  version: number;
};
export type CatalogProduct = Product & {
  imagePath?: string | null;
  imageUrl?: string | null;
  availableQuantity?: number;
  allowPreorder?: boolean;
  code: string;
  brandId: string;
  categoryId: string;
  active: boolean;
  version: number;
};
export type ProductOrder = {
  id: string;
  customerId: string;
  productId: string;
  productCode: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  total: number;
  status:
    | "Pending"
    | "AwaitingStock"
    | "PartiallyAllocated"
    | "Confirmed"
    | "Completed"
    | "Cancelled";
  preorderConsent?: boolean;
  allocatedQuantity?: number;
  outstandingQuantity?: number;
  confirmedAt?: string | null;
  version?: number;
  createdAt: string;
};
export type LiveCustomer = Customer & {
  authUserId: string | null;
  version: number;
};
export type LoanPlan = {
  id: string;
  name: string;
  interestKind: "flat_percent" | "fixed_amount";
  interestValue: number;
  termDays: number;
  installments: number;
  active: boolean;
  version: number;
};
export type LiveLoan = Loan & {
  planId: string;
  planName: string;
  termDays: number;
  interestKind: string;
  interestValue: number;
  version: number;
};
export type LivePayment = Payment & { version: number };
export type LendingWorkspace = Omit<
  DemoState,
  "customers" | "loans" | "payments" | "products"
> & {
  customers: LiveCustomer[];
  loans: LiveLoan[];
  payments: LivePayment[];
  plans: LoanPlan[];
  products: CatalogProduct[];
  orders: ProductOrder[];
  brands: CatalogReference[];
  categories: CatalogReference[];
  inventory?: {
    productId: string;
    onHand: number;
    reserved: number;
    available: number;
    outstanding?: number;
    version: number;
  }[];
  inventoryEvents?: {
    id: string;
    product_id: string;
    order_id: string | null;
    kind: string;
    quantity: number;
    previous_balance: number;
    ending_balance: number;
    remarks: string;
    created_at: string;
  }[];
  preordersEnabled?: boolean;
  isStaff: boolean;
  isOwner: boolean;
  currentCustomerId: string | null;
};
export type LendingAction =
  | "inventory.receive"
  | "inventory.adjust"
  | "order.confirm"
  | "order.cancel"
  | "order.release"
  | "order.place"
  | "product.save"
  | "brand.save"
  | "category.save"
  | "customer.enroll"
  | "customer.save"
  | "plan.save"
  | "loan.save"
  | "loan.submit"
  | "loan.decide"
  | "loan.release"
  | "payment.save"
  | "payment.post"
  | "payment.reverse";
export const productImageMaxBytes = 5 * 1024 * 1024;
export const productImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export type ProductImageUpload = { bytes: ArrayBuffer; contentType: string };
export interface LendingRepository {
  uploadProductImage(
    image: ProductImageUpload,
    uploadId: string,
  ): Promise<string>;
  load(): Promise<LendingWorkspace>;
  execute(
    action: LendingAction,
    payload: Record<string, unknown>,
    requestId: string,
  ): Promise<{ id: string }>;
  watchSession(callback: () => void): () => void;
}
