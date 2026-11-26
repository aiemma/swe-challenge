locals {
  products_segment_index_name = "segment-index"
}

resource "aws_dynamodb_table" "users" {
  name         = var.users_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "email"

  attribute {
    name = "email"
    type = "S"
  }
}

resource "aws_dynamodb_table" "groups" {
  name         = var.groups_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }
}

resource "aws_dynamodb_table" "products" {
  name         = var.products_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  attribute {
    name = "segment"
    type = "S"
  }

  global_secondary_index {
    name            = local.products_segment_index_name
    hash_key        = "segment"
    range_key       = "id"
    projection_type = "ALL"
  }

  lifecycle {
    ignore_changes = [global_secondary_index]
  }
}