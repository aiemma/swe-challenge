variable "aws_region" {
  description = "AWS region used for local DynamoDB requests."
  type        = string
  default     = "us-east-1"
}

variable "users_table_name" {
  description = "Name of the users table."
  type        = string
  default     = "users"
}

variable "products_table_name" {
  description = "Name of the products table."
  type        = string
  default     = "products"
}

variable "groups_table_name" {
  description = "Name of the access groups table."
  type        = string
  default     = "groups"
}