<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    public const FACULTIES = ['Engineering', 'Informatics', 'Design', 'Business'];
    protected $fillable = ['name', 'faculty', 'class_year', 'quote', 'featured', 'photo', 'photo_public_id'];
    protected $attributes = ['featured' => false];
    protected $casts = ['featured' => 'boolean', 'class_year' => 'integer'];

    public function scopeFilter(Builder $query, array $filters): Builder
    {
        if (isset($filters['search'])) {
            $query->where('name', 'like', '%'.$filters['search'].'%');
        }
        if (isset($filters['faculty'])) {
            $query->where('faculty', $filters['faculty']);
        }
        return $query;
    }
}
