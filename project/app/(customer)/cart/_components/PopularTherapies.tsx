import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";

import { Product } from "../types";

// Constants
const DISPLAY_LIMIT = 3;
const PLACEHOLDER_IMAGE = "/placeholder.svg";
const ADD_TO_CART_LABEL = "Add to Cart";

const IMAGE_DIMENSIONS = {
  width: 400,
  height: 300,
} as const;

interface PopularProductsProps {
  products: Product[];
  addToCart: (product: Product) => void;
}

const PopularTherapies: React.FC<PopularProductsProps> = ({
  products,
  addToCart,
}) => (
  <div className="grid gap-6 md:grid-cols-3">
    {products.slice(0, DISPLAY_LIMIT).map((product) => (
      <Card
        key={product.id}
        className="overflow-hidden transition-all hover:shadow-lg"
      >
        <Link href={`/products/${product.id}`} className="aspect-video overflow-hidden block cursor-pointer">
          <Image
            src={product.image || PLACEHOLDER_IMAGE}
            alt={product.name}
            width={IMAGE_DIMENSIONS.width}
            height={IMAGE_DIMENSIONS.height}
            className="h-full w-full object-contain transition-transform hover:scale-105"
            unoptimized
          />
        </Link>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl">{product.name}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700">{product.description}</p>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xl font-bold text-teal-600">${product.price.toString()}</p>
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" onClick={() => addToCart(product)}>
            {ADD_TO_CART_LABEL}
          </Button>
        </CardFooter>
      </Card>
    ))}
  </div>
);

export default PopularTherapies;
