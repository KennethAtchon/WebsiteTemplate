import { debugLog } from "@/shared/utils/debug";
import type { Customer, CustomerProfile } from '../types/customer.types';

const SERVICE_NAME = "customer-service";

export class CustomerService {
  static async getCustomer(customerId: string): Promise<Customer | null> {
    debugLog.warn("Customer fetching not yet implemented", { service: SERVICE_NAME, customerId });
    throw new Error('Customer fetching not implemented');
  }

  static async updateCustomer(customerId: string, updates: Partial<Customer>): Promise<Customer> {
    debugLog.warn("Customer update not yet implemented", { service: SERVICE_NAME, customerId }, updates);
    throw new Error('Customer update not implemented');
  }

  static async getCustomerProfile(customerId: string): Promise<CustomerProfile | null> {
    debugLog.warn("Customer profile fetching not yet implemented", { service: SERVICE_NAME, customerId });
    throw new Error('Customer profile fetching not implemented');
  }

  static async updateCustomerProfile(customerId: string, profile: Partial<CustomerProfile>): Promise<CustomerProfile> {
    debugLog.warn("Customer profile update not yet implemented", { service: SERVICE_NAME, customerId }, profile);
    throw new Error('Customer profile update not implemented');
  }
}