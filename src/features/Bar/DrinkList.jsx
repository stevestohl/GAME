import React, { useState } from 'react';
import { Card, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { DRINKS } from './barDrinks.js';

const byName = [...DRINKS].sort((a, b) => a.name.localeCompare(b.name));

/** 📃 Drink List: every recipe, with one search box for names and ingredients */
export default function DrinkList() {
    const [search, setSearch] = useState('');
    const wanted = search.trim().toLowerCase();
    const shown = byName.filter((drink) => !wanted || `${drink.name} ${drink.recipe.join(' ')}`.toLowerCase().includes(wanted));

    return (
        <div className="page-container">
            <Card className="main-card">
                <Card.Header className="main-card-header">DRINK LIST</Card.Header>
                <Card.Body className="p-2">
                    <Form.Control
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search a drink or ingredient"
                        aria-label="Search a drink or ingredient"
                        style={{ fontSize: '16px' }}
                    />
                    <ul className="bar-list">
                        {shown.map((drink) => (
                            <li key={drink.name}>
                                <strong>{drink.name}</strong>
                                <span>{drink.recipe.join(', ')}</span>
                                {(drink.garnish || drink.mix) && (
                                    <small>{[drink.garnish && `Garnish: ${drink.garnish}`, drink.mix && `Mix: ${drink.mix}`].filter(Boolean).join(' · ')}</small>
                                )}
                            </li>
                        ))}
                        {shown.length === 0 && <li><span>No drinks match that.</span></li>}
                    </ul>
                    <Link to="/bar" className="bar-back">← Bar Training</Link>
                </Card.Body>
            </Card>
        </div>
    );
}
