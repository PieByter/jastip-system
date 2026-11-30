import { z } from "zod";

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  recipient: z.string().trim().min(2, "Nama penerima minimal 2 karakter").max(80),
  phone: z.string().trim().min(8, "Nomor telepon tidak valid").max(20),
  line: z.string().trim().min(5, "Alamat terlalu pendek").max(300),
  city: z.string().trim().min(2).max(80),
  province: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(4).max(10),
});

export const handoverMethodSchema = z.enum([
  "courier",
  "local_courier",
  "pickup",
]);

export const checkoutSchema = z.object({
  address: addressSchema,
  handover: handoverMethodSchema,
  tncAccepted: z.literal(true, {
    error: "Syarat & ketentuan wajib disetujui.",
  }),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
