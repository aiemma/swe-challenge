output "users_table_name" {
  description = "Name of the provisioned users table."
  value       = aws_dynamodb_table.users.name
}

output "groups_table_name" {
  description = "Name of the provisioned access groups table."
  value       = aws_dynamodb_table.groups.name
}

output "products_table_name" {
  description = "Name of the provisioned products table."
  value       = aws_dynamodb_table.products.name
}

output "products_segment_index_name" {
  description = "Configured name of the products segment global secondary index."
  value       = local.products_segment_index_name

  depends_on = [aws_dynamodb_table.products]
}