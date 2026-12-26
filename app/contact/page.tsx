import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { PRODUCT } from "@/lib/product";

export const metadata: Metadata = {
  title: "Contact",
  description: `Ask the people behind ${PRODUCT.name} a question, report a name or a sign that should not be there, or say what went wrong in the town.`,
};

export default ContactForm;
