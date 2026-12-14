import { gql } from "@shopify/hydrogen";

// Hydrogen's default fragment omits `updatedAt`, which its own useCartAnalytics requires, the selling plan name and charges,
// and order discounts, which Shopify now reports only as allocations on each line.
export const CART_FRAGMENT = gql(/* GraphQL */ `
  fragment CartFragment on Cart {
    updatedAt
    lines(first: 250) {
      nodes {
        orderDiscountAllocations: discountAllocations(lineLevelOnly: false) {
          discountedAmount {
            amount
            currencyCode
          }
          sourceDiscountApplication {
            targetSelection
          }
          targetType
          ... on CartAutomaticDiscountAllocation {
            title
          }
          ... on CartCodeDiscountAllocation {
            code
          }
          ... on CartCustomDiscountAllocation {
            title
          }
        }
        sellingPlanAllocation {
          checkoutChargeAmount {
            amount
            currencyCode
          }
          priceAdjustments {
            perDeliveryPrice {
              amount
              currencyCode
            }
            price {
              amount
              currencyCode
            }
          }
          remainingBalanceChargeAmount {
            amount
            currencyCode
          }
          sellingPlan {
            name
          }
        }
      }
    }
  }
`);
