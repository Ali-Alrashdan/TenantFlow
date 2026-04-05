import { IsString, IsOptional, MinLength, MaxLength, IsIn } from 'class-validator'

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Project name cannot be empty' })
  @MaxLength(100, { message: 'Project name must be at most 100 characters' })
  name?: string

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must be at most 500 characters' })
  description?: string

  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string

  @IsOptional()
  @IsString()
  @MaxLength(20)
  color?: string

  @IsOptional()
  @IsIn(['active', 'archived'], { message: 'Status must be either active or archived' })
  status?: 'active' | 'archived'
}
