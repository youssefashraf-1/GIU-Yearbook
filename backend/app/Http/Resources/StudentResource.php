<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'faculty' => $this->faculty,
            'classYear' => $this->class_year,
            'quote' => $this->quote,
            'photo' => $this->photo ?? 'images/placeholder-portrait.svg',
            'featured' => $this->featured,
        ];
    }
}
