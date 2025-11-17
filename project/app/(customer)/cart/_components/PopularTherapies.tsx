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

import { Therapy } from "../types";

// Constants
const DISPLAY_LIMIT = 3;
const PLACEHOLDER_IMAGE = "/placeholder.svg";
const ADD_TO_CART_LABEL = "Add to Cart";

const IMAGE_DIMENSIONS = {
  width: 400,
  height: 300,
} as const;

interface PopularTherapiesProps {
  therapies: Therapy[];
  addToCart: (therapy: Therapy) => void;
}

const PopularTherapies: React.FC<PopularTherapiesProps> = ({
  therapies,
  addToCart,
}) => (
  <div className="grid gap-6 md:grid-cols-3">
    {therapies.slice(0, DISPLAY_LIMIT).map((therapy) => (
      <Card
        key={therapy.id}
        className="overflow-hidden transition-all hover:shadow-lg"
      >
        <Link href={`/therapies/${therapy.id}`} className="aspect-video overflow-hidden block cursor-pointer">
          <Image
            src={therapy.image || PLACEHOLDER_IMAGE}
            alt={therapy.name}
            width={IMAGE_DIMENSIONS.width}
            height={IMAGE_DIMENSIONS.height}
            className="h-full w-full object-contain transition-transform hover:scale-105"
            unoptimized
          />
        </Link>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl">{therapy.name}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700">{therapy.description}</p>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xl font-bold text-teal-600">${therapy.price.toString()}</p>
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" onClick={() => addToCart(therapy)}>
            {ADD_TO_CART_LABEL}
          </Button>
        </CardFooter>
      </Card>
    ))}
  </div>
);

export default PopularTherapies;
